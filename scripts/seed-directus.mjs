#!/usr/bin/env node
/**
 * Provisionne le modèle de contenu Directus décrit dans docs/directus-schema.md :
 * les 6 collections et leurs champs, les rôles Rédacteur/Éditeur avec leurs
 * permissions, l'accès en lecture du rôle Public sur le contenu publié, et
 * quelques items d'exemple pour vérifier que le site affiche du contenu réel.
 *
 * Idempotent : peut être relancé sans dupliquer ce qui existe déjà.
 *
 * Variables d'environnement attendues : DIRECTUS_URL, ADMIN_EMAIL, ADMIN_PASSWORD.
 */

const DIRECTUS_URL = (process.env.DIRECTUS_URL ?? 'http://localhost:8055').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('ADMIN_EMAIL et ADMIN_PASSWORD sont requis (voir directus/.env).');
  process.exit(1);
}

let token;

async function api(path, options = {}) {
  const res = await fetch(`${DIRECTUS_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${options.method ?? 'GET'} ${path} -> ${res.status}\n${body}`);
  }
  if (res.status === 204) return null;
  const json = await res.json();
  return json.data;
}

async function login() {
  const data = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  token = data.access_token;
}

async function collectionExists(name) {
  try {
    await api(`/collections/${name}`);
    return true;
  } catch {
    return false;
  }
}

async function ensureCollection(def) {
  if (await collectionExists(def.name)) {
    console.log(`= collection ${def.name} existe déjà`);
    return;
  }
  await api('/collections', {
    method: 'POST',
    body: JSON.stringify({
      collection: def.name,
      meta: { icon: def.icon ?? 'box', note: def.note ?? null },
      schema: {},
      fields: def.fields,
    }),
  });
  console.log(`+ collection ${def.name} créée`);
}

async function ensureRelation(collection, field, related_collection) {
  try {
    await api(`/relations/${collection}/${field}`);
    console.log(`= relation ${collection}.${field} -> ${related_collection} existe déjà`);
    return;
  } catch {
    // n'existe pas, on la crée
  }
  await api('/relations', {
    method: 'POST',
    body: JSON.stringify({
      collection,
      field,
      related_collection,
      schema: { on_delete: 'SET NULL' },
    }),
  });
  console.log(`+ relation ${collection}.${field} -> ${related_collection} créée`);
}

async function findOne(collection, filterField, filterValue) {
  const rows = await api(
    `/${collection}?filter[${filterField}][_eq]=${encodeURIComponent(filterValue)}&limit=1`,
  );
  return rows[0] ?? null;
}

async function findOneItem(collection, filterField, filterValue) {
  const rows = await api(
    `/items/${collection}?filter[${filterField}][_eq]=${encodeURIComponent(filterValue)}&limit=1`,
  );
  return rows[0] ?? null;
}

async function ensureRole(name) {
  const existing = await findOne('roles', 'name', name);
  if (existing) return existing;
  const created = await api('/roles', { method: 'POST', body: JSON.stringify({ name }) });
  console.log(`+ rôle ${name} créé`);
  return created;
}

async function ensurePolicy(name, { app_access = true } = {}) {
  const existing = await findOne('policies', 'name', name);
  if (existing) return existing;
  const created = await api('/policies', {
    method: 'POST',
    body: JSON.stringify({ name, app_access, admin_access: false }),
  });
  console.log(`+ policy ${name} créée`);
  return created;
}

async function ensureAccess({ role = null, policy }) {
  const path = role
    ? `/access?filter[role][_eq]=${role}&filter[policy][_eq]=${policy}&limit=1`
    : `/access?filter[role][_null]=true&filter[user][_null]=true&filter[policy][_eq]=${policy}&limit=1`;
  const rows = await api(path);
  if (rows[0]) return rows[0];
  const created = await api('/access', {
    method: 'POST',
    body: JSON.stringify({ role, policy }),
  });
  console.log(`+ policy ${policy} attachée au rôle ${role ?? 'Public'}`);
  return created;
}

async function getPublicPolicyId() {
  const rows = await api('/access?filter[role][_null]=true&filter[user][_null]=true&limit=1');
  return rows[0].policy;
}

async function ensurePermission({ policy, collection, action, fields, permissions, validation }) {
  const rows = await api(
    `/permissions?filter[policy][_eq]=${policy}&filter[collection][_eq]=${collection}&filter[action][_eq]=${action}&limit=1`,
  );
  const payload = {
    policy,
    collection,
    action,
    fields,
    permissions: permissions ?? {},
    validation: validation ?? null,
  };
  if (rows[0]) {
    await api(`/permissions/${rows[0].id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  } else {
    await api('/permissions', { method: 'POST', body: JSON.stringify(payload) });
  }
}

// --- champs réutilisables ---------------------------------------------

const pkField = () => ({
  field: 'id',
  type: 'uuid',
  meta: { hidden: true, readonly: true, interface: 'input-hash', special: ['uuid'] },
  schema: { is_primary_key: true, length: 36, has_auto_increment: false },
});

const statusChoices = [
  { text: 'Brouillon', value: 'draft' },
  { text: 'Publié', value: 'published' },
  { text: 'Archivé', value: 'archived' },
];

const statusField = () => ({
  field: 'status',
  type: 'string',
  meta: {
    interface: 'select-dropdown',
    width: 'full',
    options: { choices: statusChoices },
    display: 'labels',
  },
  schema: { default_value: 'draft', is_nullable: false, max_length: 20 },
});

const stringField = (field, { required = false } = {}) => ({
  field,
  type: 'string',
  meta: { interface: 'input' },
  schema: { is_nullable: !required },
});

const textField = (field) => ({
  field,
  type: 'text',
  meta: { interface: 'input-multiline' },
  schema: { is_nullable: true },
});

const wysiwygField = (field) => ({
  field,
  type: 'text',
  meta: { interface: 'input-rich-text-html' },
  schema: { is_nullable: true },
});

const fileField = (field) => ({
  field,
  type: 'uuid',
  meta: { interface: 'file-image', special: ['file'] },
  schema: { is_nullable: true },
});

const m2oField = (field) => ({
  field,
  type: 'uuid',
  meta: { interface: 'select-dropdown-m2o', special: ['m2o'] },
  schema: { is_nullable: true },
});

const dateTimeField = (field, { required = false } = {}) => ({
  field,
  type: 'timestamp',
  meta: { interface: 'datetime' },
  schema: { is_nullable: !required },
});

const floatField = (field) => ({
  field,
  type: 'float',
  meta: { interface: 'input' },
  schema: { is_nullable: true },
});

const integerField = (field) => ({
  field,
  type: 'integer',
  meta: { interface: 'input' },
  schema: { is_nullable: true },
});

const booleanField = (field) => ({
  field,
  type: 'boolean',
  meta: { interface: 'boolean' },
  schema: { default_value: false, is_nullable: true },
});

// --- définition des collections -----------------------------------------

const collectionDefs = [
  {
    name: 'articles',
    icon: 'article',
    hasStatus: true,
    fields: [
      pkField(),
      statusField(),
      stringField('title', { required: true }),
      stringField('slug', { required: true }),
      textField('excerpt'),
      wysiwygField('content'),
      fileField('cover_image'),
      m2oField('author'),
      dateTimeField('published_at'),
      stringField('seo_title'),
      textField('seo_description'),
    ],
    relations: [
      { field: 'cover_image', related: 'directus_files' },
      { field: 'author', related: 'directus_users' },
    ],
  },
  {
    name: 'evenements',
    icon: 'nights_stay',
    hasStatus: true,
    fields: [
      pkField(),
      statusField(),
      stringField('title', { required: true }),
      stringField('slug', { required: true }),
      dateTimeField('date_debut', { required: true }),
      dateTimeField('date_fin'),
      stringField('lieu', { required: true }),
      floatField('lieu_latitude'),
      floatField('lieu_longitude'),
      wysiwygField('description'),
      textField('meteo_prevue'),
      {
        field: 'statut_evenement',
        type: 'string',
        meta: {
          interface: 'select-dropdown',
          options: {
            choices: [
              { text: 'Prévu', value: 'prevu' },
              { text: 'Confirmé', value: 'confirme' },
              { text: 'Annulé', value: 'annule' },
              { text: 'Complet', value: 'complet' },
            ],
          },
        },
        schema: { default_value: 'prevu', is_nullable: false, max_length: 20 },
      },
      integerField('places_max'),
      booleanField('inscription_requise'),
      fileField('image'),
    ],
    relations: [{ field: 'image', related: 'directus_files' }],
  },
  {
    name: 'membres_bureau',
    icon: 'group',
    hasStatus: true,
    fields: [
      pkField(),
      statusField(),
      stringField('nom', { required: true }),
      stringField('prenom', { required: true }),
      stringField('fonction', { required: true }),
      fileField('photo'),
      textField('bio'),
      stringField('email'),
      integerField('ordre_affichage'),
    ],
    relations: [{ field: 'photo', related: 'directus_files' }],
  },
  {
    name: 'pages_statiques',
    icon: 'description',
    hasStatus: true,
    fields: [
      pkField(),
      statusField(),
      stringField('slug', { required: true }),
      stringField('title', { required: true }),
      wysiwygField('content'),
      stringField('seo_title'),
      textField('seo_description'),
    ],
    relations: [],
  },
  {
    name: 'galerie_albums',
    icon: 'photo_library',
    hasStatus: true,
    fields: [
      pkField(),
      statusField(),
      stringField('titre', { required: true }),
      dateTimeField('date'),
      m2oField('evenement'),
      fileField('cover_image'),
    ],
    relations: [
      { field: 'evenement', related: 'evenements' },
      { field: 'cover_image', related: 'directus_files' },
    ],
  },
  {
    name: 'galerie_photos',
    icon: 'photo',
    hasStatus: false,
    fields: [
      pkField(),
      m2oField('album'),
      fileField('image'),
      stringField('legende'),
      integerField('ordre'),
    ],
    relations: [
      { field: 'album', related: 'galerie_albums' },
      { field: 'image', related: 'directus_files' },
    ],
  },
  {
    name: 'materiel',
    icon: 'telescope',
    hasStatus: true,
    fields: [
      pkField(),
      statusField(),
      stringField('nom', { required: true }),
      textField('description'),
      stringField('categorie'),
      fileField('photo'),
      booleanField('disponible'),
      integerField('quantite'),
    ],
    relations: [{ field: 'photo', related: 'directus_files' }],
  },
];

// --- exécution -----------------------------------------------------------

async function main() {
  await login();
  console.log(`Connecté à ${DIRECTUS_URL} en tant que ${ADMIN_EMAIL}`);

  for (const def of collectionDefs) {
    await ensureCollection(def);
  }
  for (const def of collectionDefs) {
    for (const rel of def.relations) {
      await ensureRelation(def.name, rel.field, rel.related);
    }
  }

  const redacteurRole = await ensureRole('Rédacteur');
  const redacteurPolicy = await ensurePolicy('Rédacteur');
  await ensureAccess({ role: redacteurRole.id, policy: redacteurPolicy.id });

  const editeurRole = await ensureRole('Éditeur');
  const editeurPolicy = await ensurePolicy('Éditeur');
  await ensureAccess({ role: editeurRole.id, policy: editeurPolicy.id });

  const publicPolicyId = await getPublicPolicyId();

  // NOTE — limitation de licence Directus : sur une instance self-hosted sans
  // clé "Open Innovation Grant", toute permission *restreinte* (liste de champs
  // partielle, filtre par item comme status=published) est rejetée avec
  // "custom_permission_rules_enabled is a restricted resource". Seules les
  // permissions non restreintes (fields: ['*'], sans filtre) fonctionnent.
  // Voir docs/directus-schema.md pour le détail et la marche à suivre si vous
  // obtenez une clé de licence.
  for (const def of collectionDefs) {
    // Rédacteur et Éditeur : mêmes droits techniques (CRUD complet), en
    // l'absence de licence permettant de restreindre le champ `status` ou
    // de filtrer par item. La distinction reste documentée pour le jour où
    // une clé de licence serait ajoutée.
    for (const policy of [redacteurPolicy, editeurPolicy]) {
      for (const action of ['create', 'read', 'update', 'delete']) {
        await ensurePermission({ policy: policy.id, collection: def.name, action, fields: ['*'] });
      }
    }

    // Public : lecture seule, tous champs, sans filtre par item (le filtrage
    // sur le contenu publié est fait côté Astro, dans le loader — voir
    // src/lib/directus-loader.ts et docs/directus-schema.md).
    await ensurePermission({
      policy: publicPolicyId,
      collection: def.name,
      action: 'read',
      fields: ['*'],
    });
  }
  console.log('Rôles et permissions configurés (Administrateur / Rédacteur / Éditeur / Public).');

  // --- contenu d'exemple, pour vérifier que le site affiche du contenu réel ---

  const pages = [
    {
      slug: 'qui-sommes-nous',
      title: 'Qui sommes-nous ?',
      content:
        "<p>Le club se réunit toutes les deux semaines en soirée au Manoir de Bigard, à Louviers. À chaque séance, un membre présente un sujet qui lui tient à cœur : une planète du système solaire, une galaxie, la matière noire, ou tout autre coin de l'Univers.</p>" +
        "<p>Quand le ciel le permet, la séance se transforme en observation. On s'éloigne autant que possible de la pollution lumineuse et on sort les télescopes — dont ceux du club, prêtés gratuitement aux adhérents pour qu'ils trouvent l'instrument qui leur correspond.</p>" +
        '<p>Une question, une envie de nous rejoindre ? Écrivez-nous à <a href="mailto:contact@astrolouviers.fr">contact@astrolouviers.fr</a>.</p>',
    },
    {
      slug: 'statuts',
      title: 'Statuts',
      content:
        "<p>Le Club d'Astronomie de Louviers (CAL27) est une association loi 1901. Les statuts complets sont disponibles en réunion ou sur demande auprès du bureau.</p>",
    },
    {
      slug: 'adhesion',
      title: 'Adhésion',
      content:
        '<p>La cotisation annuelle est de 25€ (15€ pour les étudiants). Contactez-nous pour rejoindre le club.</p>',
    },
    {
      slug: 'contact',
      title: 'Contact',
      content:
        '<p>Écrivez-nous à <a href="mailto:contact@astrolouviers.fr">contact@astrolouviers.fr</a>.</p>',
    },
    {
      slug: 'astrokidz',
      title: 'AstroKidz',
      content:
        "<p>AstroKidz propose aux enfants des séances et activités d'initiation à l'astronomie. Renseignez-vous auprès du club pour les prochaines dates.</p>",
    },
    {
      slug: 'politique-de-confidentialite',
      title: 'Politique de confidentialité',
      content: `<p>Le Club d'Astronomie de Louviers accorde une importance toute particulière au droit à la vie privée des internautes et s'engage à protéger leurs données personnelles selon la législation française et européenne en vigueur. Aucune donnée personnelle n'est demandée aux visiteurs pour leur permettre de consulter le site Internet www.astrolouviers.fr.</p>
<p>La présente politique de confidentialité expose nos pratiques concernant les informations que nous pouvons collecter sur le Site et leur utilisation.</p>
<h2>1. Identité du responsable de traitement</h2>
<p>Le CAL (Club d'Astronomie de Louviers), telle qu'identifiée ci-dessous, agit en qualité de Responsable de traitement à l'égard des données personnelles collectées sur le Site :</p>
<p>Club d'Astronomie de Louviers<br>SIRET : <br>CAL, Mairie de Louviers, BP 621, 27406 LOUVIERS CEDEX</p>
<h2>2. Portée et acceptation de notre Politique de Confidentialité</h2>
<p>La présente Politique de Confidentialité s'applique à toutes les informations collectées à partir de www.astrolouviers.fr ou astrolouviers.fr et ne s'applique pas aux informations collectées à partir d'autres sources comme notre page Facebook.</p>
<p>En utilisant notre site, vous acceptez les termes de notre Politique de Confidentialité. Si vous refusez les termes de notre Politique de Confidentialité, nous vous demandons de ne pas nous transmettre d'information à caractère personnel.</p>
<h2>3. Données collectées sur notre site</h2>
<h3>3.1 Quelles sont ces données ?</h3>
<p>Nous collectons dans notre base de données diverses informations comme vos noms, prénoms, adresse mail, mot de passe, données de connexion, données de navigation.</p>
<p>Le caractère obligatoire ou facultatif des données vous est signalé lors de la collecte par un astérisque. Certaines données sont collectées automatiquement du fait de vos actions sur le site mais elles restent alors anonymes. Elles servent alors à générer des mesures d'audience sur les pages consultées sur notre site.</p>
<h3>3.2 Quand ?</h3>
<p>Nous collectons les informations que vous nous fournissez notamment quand :</p>
<ul>
<li>vous adhérez à notre association</li>
<li>vous vous inscrivez à notre Newsletter</li>
<li>vous nous contactez</li>
</ul>
<h3>3.3 Finalités de la collecte des informations personnelles</h3>
<p>Notre club d'astronomie est une association loi 1901, nous restreignons donc au maximum la collecte des données personnelles et ne les utilisons uniquement que pour revenir vers vous.</p>
<p>Ces données personnelles ne pourront en aucun cas être transmises ou cédées à des tiers sans modification préalable de cette Politique de Confidentialité. Il faudra alors que vous redonniez votre accord pour cette nouvelle Politique de Confidentialité.</p>
<p>Les destinataires des données personnelles recueillies peuvent être le secrétariat, la trésorerie et la présidence du Club d'Astronomie de Louviers.</p>
<p>Enfin, le Club d'Astronomie de Louviers peut être amené à divulguer les données personnelles aux autorités judiciaires, aux forces de l'ordre ou à toute autorité lorsque cela est requis par la loi ou si nous sommes tenus au respect d'une obligation légale à laquelle nous sommes soumis.</p>
<h3>3.4 Durée de conservation</h3>
<p>Le Club d'Astronomie de Louviers conserve vos données personnelles aussi longtemps que cela nous est nécessaire pour la réalisation des finalités pour lesquelles elles ont été collectées.</p>
<h2>4. Vos droits</h2>
<p>Conformément à la loi « Informatique et libertés » du 6 janvier 1978 (art. 34), vous disposez d'un droit d'accès, de modification, de rectification et de suppression des données qui vous concernent. Pour exercer ces droits, vous pouvez :</p>
<ul>
<li>Contacter le webmaster du site en écrivant un mail à <a href="mailto:webmaster@astrolouviers.fr">webmaster@astrolouviers.fr</a></li>
<li>Contacter l'association en écrivant à CAL, Mairie de Louviers, BP 621, 27406 LOUVIERS CEDEX</li>
</ul>
<p>Vous avez également le droit de porter une réclamation auprès de la CNIL (Commission Nationale de l'Informatique et des Libertés).</p>
<h2>5. Sécurité</h2>
<p>La sécurité est importante à nos yeux, aussi les risques d'interception ou de récupération de vos données par des tiers sont limités, mais nous ne pouvons le garantir. En nous transmettant des données personnelles, vous acceptez ce risque et, dans la limite de ce qui est autorisé par les lois en vigueur, nous ne pourrons être tenus pour responsables en cas de dommage direct ou indirect, de pertes, de coûts, que ce soit contractuel, délictuel, y compris par négligence, que vous pourriez subir en cas d'accès non autorisé, de perte ou d'altération de vos données.</p>`,
    },
  ];
  for (const page of pages) {
    const existing = await findOneItem('pages_statiques', 'slug', page.slug);
    if (existing) continue;
    await api('/items/pages_statiques', {
      method: 'POST',
      body: JSON.stringify({ ...page, status: 'published' }),
    });
    console.log(`+ page_statique ${page.slug} créée`);
  }

  const membreExistant = await findOneItem('membres_bureau', 'email', 'presidence@cal27.fr');
  if (!membreExistant) {
    await api('/items/membres_bureau', {
      method: 'POST',
      body: JSON.stringify({
        status: 'published',
        nom: 'Dupont',
        prenom: 'Claire',
        fonction: 'Présidente',
        email: 'presidence@cal27.fr',
        ordre_affichage: 1,
      }),
    });
    console.log('+ membre du bureau exemple créé');
  }

  const articleExistant = await findOneItem('articles', 'slug', 'bienvenue-sur-le-nouveau-site');
  if (!articleExistant) {
    await api('/items/articles', {
      method: 'POST',
      body: JSON.stringify({
        status: 'published',
        title: 'Bienvenue sur le nouveau site du club',
        slug: 'bienvenue-sur-le-nouveau-site',
        excerpt: "Le site du club d'astronomie CAL27 fait peau neuve.",
        content:
          "<p>Retrouvez ici toutes nos actualités et nos prochaines soirées d'observation.</p>",
        published_at: new Date().toISOString(),
      }),
    });
    console.log('+ article exemple créé');
  }

  const evenementExistant = await findOneItem(
    'evenements',
    'slug',
    'soiree-observation-inaugurale',
  );
  if (!evenementExistant) {
    const dateDebut = new Date();
    dateDebut.setDate(dateDebut.getDate() + 14);
    await api('/items/evenements', {
      method: 'POST',
      body: JSON.stringify({
        status: 'published',
        title: "Soirée d'observation inaugurale",
        slug: 'soiree-observation-inaugurale',
        date_debut: dateDebut.toISOString(),
        lieu: 'Manoir de Bigard, Louviers',
        description: '<p>Venez observer la Lune et les planètes visibles avec nos instruments.</p>',
        statut_evenement: 'confirme',
        inscription_requise: false,
      }),
    });
    console.log('+ événement exemple créé');
  }

  const materielExemple = [
    {
      nom: 'Dobson 200mm',
      categorie: 'Télescope',
      description: "Télescope Dobson 200mm, idéal pour l'observation du ciel profond.",
      disponible: true,
    },
    {
      nom: 'Jumelles 10x50',
      categorie: 'Jumelles',
      description: "Jumelles 10x50, pratiques pour débuter l'observation.",
      disponible: true,
    },
  ];
  for (const item of materielExemple) {
    const existing = await findOneItem('materiel', 'nom', item.nom);
    if (existing) continue;
    await api('/items/materiel', {
      method: 'POST',
      body: JSON.stringify({ ...item, status: 'published' }),
    });
    console.log(`+ matériel ${item.nom} créé`);
  }

  console.log('\nSeed terminé.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
