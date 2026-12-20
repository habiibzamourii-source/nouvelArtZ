const CFG = window.ARTIZPRO;
const db = supabase.createClient(CFG.supabaseUrl, CFG.supabaseCle);

// Le site couvre seulement la ville de Bizerte
const VILLE = 'Bizerte';

const $ = (s, racine = document) => racine.querySelector(s);
const param = (nom) => new URLSearchParams(location.search).get(nom);

// Tout texte venant de la base passe par esc() avant d'être affiché
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dinars = (n) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(n) + ' DT';
const prixTexte = (p) => p == null ? 'Sur devis' : 'À partir de ' + dinars(p);
// Les caractères invisibles gardent le numéro dans le bon sens en arabe
const telTexte = (t) => `\u2066+216 ${t.slice(0, 2)} ${t.slice(2, 5)} ${t.slice(5)}\u2069`;
const dateTexte = (d) => new Date(d).toLocaleDateString(LANGUE === 'ar' ? 'ar-TN' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const urlImage = (image) => image;
const lienWhatsapp = (numero, texte) => `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`;

// 8 chiffres, avec ou sans +216 / 00216
function lireTelephone(saisie) {
  const n = saisie.replace(/\D/g, '').replace(/^(00)?216(?=\d{8}$)/, '');
  return /^[2-9]\d{7}$/.test(n) ? n : null;
}

async function appeler(nom, args) {
  const { data, error } = await db.rpc(nom, args);
  if (error) throw error;
  return data;
}

let promesseMetiers;
function chargerMetiers() {
  return promesseMetiers ??= db.from('metiers').select('*').order('id').then(({ data, error }) => {
    if (error) throw error;
    for (const m of data) {
      if (m.nom_ar) TRADUCTIONS[m.nom] ??= m.nom_ar;
      if (m.categorie_ar) TRADUCTIONS[m.categorie] ??= m.categorie_ar;
    }
    return data.filter((m) => m.genre !== 'produit');   // les métiers seulement
  });
}

function message(el, texte, type = '') {
  el.className = 'message ' + type;
  el.textContent = texte;
  el.hidden = !texte;
  if (texte) el.scrollIntoView({ block: 'nearest' });
}

const ERREURS = [
  ['LIMITE_PACK_GRATUIT', `Le pack Gratuit permet ${CFG.limiteGratuite} services publiés. Passez au pack Pro ou retirez un service.`],
  ['RESERVE_AU_PACK_PRO', 'La galerie est réservée au pack Pro.'],
  ['LIMITE_GALERIE', 'Votre galerie contient déjà 10 photos. Supprimez-en une pour en ajouter.'],
  ['ALERTES_ABSENTES', 'Les alertes ne sont pas encore installées sur le site.'],
  ['PHOTO', 'Cette photo ne peut pas être lue. Choisissez un fichier JPG ou PNG.'],
  ['AVIS_PRO', 'Les avis des clients sont réservés au pack Pro.'],
  ['DEMANDE_FERMEE', 'Cette demande n’est plus ouverte.'],
  ['ASSEZ_DE_REPONSES', 'Cette demande a déjà reçu 5 réponses.'],
  ['COMPTE_SUSPENDU', 'Votre compte est suspendu. Contactez ArtizPro.'],
  ['RESERVE_AUX_CLIENTS', 'Seul un compte client peut publier une demande.'],
  ['TROP_DEMANDES', 'Vous avez déjà publié 5 demandes aujourd’hui. Réessayez demain.'],
  ['LIEN_UTILISE', 'Ce lien a déjà servi ou n’est plus valable.'],
  ['IDENTIFIANTS', 'Numéro ou mot de passe incorrect.'],
  ['TROP_ESSAIS', 'Trop d’essais. Réessayez plus tard.'],
  ['ID_INVALIDE', 'Cet ID Payé n’existe pas ou a déjà été utilisé.'],
  ['CHAMPS_INVALIDES', 'Un champ n’est pas valable. Vérifiez le formulaire.'],
  ['SESSION_EXPIREE', 'Votre session est terminée. Reconnectez-vous.'],
  ['PGRST202', 'Le site n’est pas encore installé : exécutez installation.sql dans Supabase.'],
  ['NUMERO_PRIS', 'Ce numéro a déjà un compte. Connectez-vous.'],
  ['Failed to fetch', 'Connexion internet interrompue. Vérifiez votre réseau, puis réessayez.'],
];
function texteErreur(e) {
  console.error(e);
  const brut = `${e?.code ?? ''} ${e?.message ?? e}`;
  return ERREURS.find(([cle]) => brut.includes(cle))?.[1] ?? 'L’opération n’a pas abouti. Réessayez dans un instant.';
}

async function pendant(bouton, action) {
  bouton.disabled = true;
  try { return await action(); } finally { bouton.disabled = false; }
}

const avatar = (p, taille = '') => p.photo
  ? `<img class="avatar ${taille}" src="${esc(urlImage(p.photo))}" alt="">`
  : `<span class="avatar ${taille}" aria-hidden="true">${esc((p.nom_entreprise || '?')[0].toUpperCase())}</span>`;
const etoiles = (p) => Number(p.nb_avis) ? `<span class="note"><i class="fa-solid fa-star" aria-hidden="true"></i><b>${Number(p.note).toLocaleString('fr-FR', { minimumFractionDigits: 1 })}</b><span class="gris">(${p.nb_avis})</span></span>` : '';
const disponible = (p) => p.disponible ? '<span class="dispo">Disponible maintenant</span>' : '';
const echarpe = () => '';
const badgePro = (p) => p.pro ? '<span class="pro">Pro</span>' : '';

// Image du service, sinon photo du métier
function imageService(s, metiers) {
  const src = s.image ? urlImage(s.image) : metiers.find((m) => m.nom === s.metier)?.image_url;
  return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '';
}

const carteService = (s, metiers) => `
  <a class="service" href="service.html?id=${s.id}">
    <div class="service-image">${imageService(s, metiers)}</div>
    <div class="vendeur">${avatar(s)}<span>${esc(s.nom_entreprise)}</span>${badgePro(s)}${etoiles(s)}</div>
    <h3>${esc(s.titre)}</h3>
    <div class="bas-carte"><span class="prix">${prixTexte(s.prix)}</span></div>
    ${disponible(s)}
  </a>`;

const carteProfil = (p, avecAppel = false) => `
  <div class="prestataire"><a href="profil-prestataire.html?id=${p.id}">
    ${avatar(p, 'moyen')}
    <div><h3><span>${esc(p.nom_entreprise)}</span> ${badgePro(p)}</h3>${etoiles(p)}
    <div class="petit">${esc(p.specialite)}</div>
    ${disponible(p)}
    <p>${esc(p.description)}</p></div></a>
    ${avecAppel ? `<div class="contact-direct"><a class="btn btn-vert" data-contact="appel" data-profil="${p.id}" href="tel:+216${p.telephone}"><i class="fa-solid fa-phone"></i> <span>${telTexte(p.telephone)}</span></a><a class="btn btn-contour" data-contact="whatsapp" data-profil="${p.id}" target="_blank" rel="noopener" href="${lienWhatsapp('216' + p.telephone, 'Bonjour, j’ai une urgence. Je vous contacte depuis ArtizPro.tn.')}"><i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span></a></div>` : ''}
  </div>`;

const etatVide = (titre, texte, action = '') => `<div class="vide"><i class="fa-solid fa-magnifying-glass"></i><h3>${titre}</h3><p class="gris">${texte}</p>${action}</div>`;

async function remplirMetiers(select, premier) {
  const groupes = {};
  const liste = await chargerMetiers();
  for (const m of liste) (groupes[m.categorie || 'Autres services'] ??= []).push(m.nom);
  select.innerHTML = `<option value="">${premier}</option>` + Object.entries(groupes).map(([c, noms]) =>
    `<optgroup label="${esc(c)}">${noms.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`).join('');
}

// Une vue ou un clic compte une fois par visite
function compter(profil, type) {
  if (profil === session.lire('compte')) return;
  const cle = `stat-${type}-${profil}`;
  try { if (sessionStorage.getItem(cle)) return; sessionStorage.setItem(cle, '1'); } catch {}
  db.rpc('compter_vue', { p_compte: profil, p_type: type }).then(() => {});
}

function boutonsContact(p, sujet) {
  return `
    <a class="btn btn-vert btn-large" data-contact="whatsapp" target="_blank" rel="noopener" href="${lienWhatsapp('216' + p.telephone, sujet)}"><i class="fa-brands fa-whatsapp"></i> Écrire sur WhatsApp</a>
    <a class="btn btn-contour btn-large" data-contact="appel" href="tel:+216${p.telephone}"><i class="fa-solid fa-phone"></i> ${telTexte(p.telephone)}</a>`;
}
function suivreContacts(racine, profil) {
  racine.querySelectorAll('[data-contact]').forEach((a) => a.addEventListener('click', () => compter(profil, a.dataset.contact)));
}

// Lien complet vers une page du site
const lienSite = (page) => new URL(page, location.href).href;
function boutonsPartage(lien, texte) {
  return `<div class="actions partage"><a class="btn btn-vert" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texte + ' ' + lien)}"><i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span></a>
    <a class="btn btn-contour" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(lien)}"><i class="fa-brands fa-facebook"></i> <span>Facebook</span></a>
    <button type="button" class="btn btn-contour" data-copier="${esc(lien)}"><i class="fa-solid fa-link"></i> <span>Copier le lien</span></button></div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copier]');
  if (!b) return;
  const t = $('span', b);
  try { await navigator.clipboard.writeText(b.dataset.copier); t.textContent = 'Lien copié'; }
  catch { prompt(T('Copiez ce lien :'), b.dataset.copier); }
  setTimeout(() => { t.textContent = 'Copier le lien'; }, 2500);
});
const lienSignaler = (type, cible) => `<a class="lien petit gris" href="signaler.html?type=${type}&cible=${encodeURIComponent(cible)}"><i class="fa-solid fa-flag"></i> Signaler</a>`;
// Temps restant avant l'ouverture d'une demande
const attente = (d) => { const m = Math.max(1, Math.ceil((new Date(d) - Date.now()) / 6e4)); return m < 60 ? `${m} min` : `${Math.ceil(m / 60)} h`; };
const DELAIS = { urgent: 'Urgent', '48h': 'Sous 48 heures', semaine: 'Cette semaine', souple: 'Pas pressé' };
const prixReponse = (p) => p == null ? 'Prix à voir sur place' : dinars(p);
// Réduit une photo et la donne au format enregistré dans la base
async function preparerPhoto(fichier, max) {
  let source;
  try { source = await createImageBitmap(fichier); } catch { throw new Error('PHOTO'); }
  const r = Math.min(1, max / Math.max(source.width, source.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(source.width * r), height: Math.round(source.height * r) });
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .72);
}
const photosDemande = (photos) => photos?.length ? `<div class="photos-demande">${photos.map((f) => `<button type="button" data-agrandir aria-label="Agrandir la photo"><img src="${esc(f)}" alt=""></button>`).join('')}</div>` : '';
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-agrandir]');
  if (!b) return;
  const d = document.createElement('dialog');
  d.innerHTML = `<img src="${b.querySelector('img').src}" alt="">`;
  d.addEventListener('click', () => d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
});
const listeAvis = (avis) => avis.map((a) => `<article class="avis"><div class="vendeur"><strong>${esc(a.nom)}</strong>${a.verifie ? '<span class="dispo verifie"><i class="fa-solid fa-circle-check"></i> Demande faite sur ArtizPro</span>' : ''}<span class="note" role="img" aria-label="${a.note}/5">${'<i class="fa-solid fa-star"></i>'.repeat(a.note)}${'<i class="fa-regular fa-star"></i>'.repeat(5 - a.note)}</span><span class="lieu petit">${dateTexte(a.cree_le)}</span></div><p class="texte">${esc(a.commentaire)}</p>${lienSignaler('avis', a.id)}</article>`).join('');

// Session : un jeton gardé dans ce navigateur pendant 30 jours
const session = {
  lire: (cle = 'jeton') => localStorage.getItem('artizpro_' + cle),
  ouvrir({ jeton, compte, type }) {
    localStorage.setItem('artizpro_jeton', jeton); localStorage.setItem('artizpro_compte', compte); localStorage.setItem('artizpro_role', type);
  },
  fermer() { for (const c of ['jeton', 'compte', 'role']) localStorage.removeItem('artizpro_' + c); },
  // 'client', 'artisan' ou null si personne n'est connecté
  role() { return this.lire() ? this.lire('role') ?? 'artisan' : null; },
  espace() { return this.role() === 'client' ? 'client.html' : 'espace.html'; },
};
const lireHoraires = (h) => {
  try { let v = JSON.parse(h); if (typeof v === 'string') v = JSON.parse(v); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
};
// Appel réservé au prestataire connecté
const monAppel = (nom, args = {}) => appeler(nom, { p_jeton: session.lire(), ...args });

const versConnexion = () => {
  location.replace('connexion.html?suite=' + encodeURIComponent(location.pathname.split('/').pop() + location.search + location.hash));
  return new Promise(() => {});
};
// Client ou artisan connecté, sinon null
async function quiSuisJe() {
  if (!session.lire()) return null;
  try { return (await monAppel('qui_suis_je'))[0] ?? null; } catch (e) {
    if (!String(e.message).includes('SESSION_EXPIREE')) throw e;
    session.fermer();
    return null;
  }
}
// Demande au serveur d'envoyer les notifications en attente, sans faire attendre la page
function declencherAlertes() {
  return fetch(CFG.supabaseUrl + '/functions/v1/alerter', {
    method: 'POST', keepalive: true, body: '{}',
    headers: { 'Content-Type': 'application/json', apikey: CFG.supabaseCle, Authorization: 'Bearer ' + CFG.supabaseCle },
  }).catch(() => {});
}
async function seDeconnecter() {
  if (typeof alertes !== 'undefined') await alertes.desactiver().catch(console.error);
  try { await monAppel('se_deconnecter'); } catch (e) { console.error(e); }
  session.fermer();
  location.replace('index.html');
}

async function monProfil() {
  if (session.role() === 'client') { location.replace('client.html'); return new Promise(() => {}); }
  if (session.lire()) {
    try {
      const [p] = await monAppel('mon_compte');
      if (p) return { ...p, id: p.compte_id, horaires: lireHoraires(p.horaires) };
    } catch (e) {
      if (!String(e.message).includes('SESSION_EXPIREE')) throw e;
    }
    session.fermer();
  }
  return versConnexion();
}

// Barre du bas sur téléphone : 4 rubriques et l'action principale au centre
function barreMobile() {
  const lien = (href, icone, texte, centre = false) =>
    `<a href="${href}" ${centre ? 'class="centre"' : ''}><span class="icone"><i class="fa-solid ${icone}"></i></span><span class="nom">${texte}</span></a>`;
  if (session.role() === 'artisan') {
    return lien('index.html', 'fa-house', 'Accueil') + lien('espace.html#demandes', 'fa-inbox', 'Demandes')
      + lien('espace.html#urgences', 'fa-bolt', 'Urgences', true) + lien('espace.html#interventions', 'fa-calendar-check', 'Interventions')
      + lien('espace.html#menu', 'fa-user', 'Mon espace');
  }
  return lien('index.html', 'fa-house', 'Accueil') + lien('recherche.html', 'fa-magnifying-glass', 'Artisans')
    + lien('besoin.html', 'fa-bolt', 'Urgence', true) + lien('metiers.html', 'fa-compass', 'Métiers')
    + (session.role() ? lien(session.espace(), 'fa-user', 'Mon espace') : lien('connexion.html', 'fa-user', 'Connexion'));
}
function marquerBarre() {
  const page = location.pathname.split('/').pop() || 'index.html', ici = page + location.hash;
  const liens = [...document.querySelectorAll('.barre-mobile a')];
  let actif = liens.find((a) => a.getAttribute('href') === ici) || liens.find((a) => a.getAttribute('href') === page)
    || liens.find((a) => a.getAttribute('href').split('#')[0] === page && ['espace.html', 'client.html'].includes(page))
    || (page === 'choix.html' || page.startsWith('inscription') ? liens.at(-1) : null);
  for (const a of liens) { a.classList.toggle('actif', a === actif); a.toggleAttribute('aria-current', a === actif); }
}

// Les chiffres des tableaux de bord montent de 0 à leur valeur, une seule fois
function compterJusqua(zone) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  zone.querySelectorAll('[data-compte]').forEach((el) => {
    const fin = Number(el.dataset.compte), suite = el.dataset.suite ?? '';
    if (calme || !fin || el.dataset.vu === String(fin)) { el.textContent = fin + suite; el.dataset.vu = fin; return; }
    el.dataset.vu = fin;
    const debut = performance.now(), duree = 700;
    const pas = (t) => {
      const k = Math.min(1, (t - debut) / duree), v = Math.round(fin * (1 - Math.pow(1 - k, 3)));
      el.textContent = v + suite;
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
}

// Installer l'application sur le téléphone (Android : bouton du navigateur ; iPhone : explication)
let invitationInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitationInstall = e; afficherInstall(); });
function afficherInstall() {
  const zone = document.getElementById('installer');
  const installee = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let refus = false; try { refus = localStorage.getItem('artizpro_install') === 'non'; } catch {}
  const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (!zone || installee || refus || (!invitationInstall && !iphone)) return;
  zone.innerHTML = `<div class="installer"><i class="fa-solid fa-mobile-screen-button"></i><div><strong>Installez l’application ArtizPro</strong><span class="petit">Une icône sur votre téléphone, en plein écran, avec les alertes.</span></div>
    <button class="btn btn-noir" type="button" data-installer>Installer</button><button class="fermer" type="button" data-plus-tard aria-label="Plus tard"><i class="fa-solid fa-xmark"></i></button></div>`;
  zone.querySelector('[data-plus-tard]').addEventListener('click', () => { try { localStorage.setItem('artizpro_install', 'non'); } catch {} zone.innerHTML = ''; });
  zone.querySelector('[data-installer]').addEventListener('click', async () => {
    if (invitationInstall) { invitationInstall.prompt(); await invitationInstall.userChoice; invitationInstall = null; zone.innerHTML = ''; return; }
    zone.querySelector('.installer').outerHTML = `<div class="installer"><i class="fa-solid fa-arrow-up-from-bracket"></i><div><strong>Sur iPhone</strong><span class="petit">Touchez le bouton Partager de Safari, puis « Sur l’écran d’accueil ».</span></div></div>`;
  });
}
document.addEventListener('DOMContentLoaded', afficherInstall);

// En-tête, catégories et pied de page, identiques sur toutes les pages
async function majPastilles() {
  try {
    const n = await monAppel('compter_demandes');
    for (const [nom, total] of Object.entries(n)) {
      document.querySelectorAll(`a[href="espace.html#${nom}"], [data-onglet="${nom}"]`).forEach((l) => {
        l.querySelector('.pastille')?.remove();
        if (total) l.insertAdjacentHTML('beforeend', `<span class="pastille">${total}</span>`);
      });
    }
    return n;
  } catch (e) { console.error(e); return {}; }
}
function habiller() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const actif = (p) => page === p ? 'class="actif" aria-current="page"' : '';
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="entete"><div class="zone">
      ${page === 'index.html' ? '' : '<button type="button" class="retour" id="retour" aria-label="Retour"><i class="fa-solid fa-arrow-left"></i></button>'}
      <a class="logo" href="index.html" aria-label="ArtizPro.tn, accueil"><i class="fa-solid fa-hammer"></i>ArtizPro<small>.tn</small></a>
      <form class="mini-recherche" action="recherche.html" role="search">
        <input name="q" placeholder="Rechercher" aria-label="Rechercher un service" value="${esc(param('q'))}">
        <button aria-label="Rechercher"><i class="fa-solid fa-magnifying-glass"></i></button>
      </form>
      <nav class="menu" aria-label="Principal">
        ${{
          artisan: `<a href="espace.html#urgences"><i class="fa-solid fa-bolt"></i> <span>Urgences des clients</span></a>
            <a href="espace.html#demandes">Demandes</a><a href="espace.html#interventions">Mes interventions</a>
            <a href="espace.html">Mon espace</a><a class="btn" href="espace.html?nouveau=1">Publier un service</a>`,
          client: `<a href="besoin.html"><i class="fa-solid fa-bolt"></i> <span>Publier une urgence</span></a>
            <a href="aide.html">Comment ça marche</a><a class="btn" href="client.html">Mon espace</a>`,
        }[session.role()] ?? `<a href="besoin.html"><i class="fa-solid fa-bolt"></i> <span>Publier une urgence</span></a>
          <a href="aide.html">Comment ça marche</a>
          <a href="connexion.html">Connexion</a><a class="btn" href="prestataire.html">Devenir prestataire</a>`}
      </nav>
      <button type="button" class="langue" id="langue">${LANGUE === 'ar' ? 'Français' : 'العربية'}</button>
    </div></header>
    <nav class="categories ${['index.html', 'recherche.html', 'metiers.html'].includes(page) ? '' : 'cachee-mobile'}" aria-label="Catégories"><div class="zone"><a href="metiers.html" ${actif('metiers.html')}><i class="fa-solid fa-compass"></i>Tous les métiers</a></div></nav>`);
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="pied"><div class="zone">
      <div><div class="logo"><i class="fa-solid fa-hammer"></i>ArtizPro<small>.tn</small></div><p class="petit"><span>© ${new Date().getFullYear()} ArtizPro.tn</span>, <span>Bizerte</span></p></div>
      <nav aria-label="Pied de page"><a href="aide.html">Comment ça marche</a><a href="metiers.html">Métiers</a><a href="tarifs.html">Tarifs</a><a href="prestataire.html">Devenir prestataire</a><a href="regles.html">Règles du site</a><a href="signaler.html">Signaler un problème</a><a href="contact.html">Contact</a></nav>
    </div></footer>
    <nav class="barre-mobile" aria-label="Navigation mobile">${barreMobile()}</nav>`);
  marquerBarre();
  window.addEventListener('hashchange', marquerBarre);
  // Bouton retour : indispensable quand le site est installé comme une application (pas de barre du navigateur)
  $('#retour')?.addEventListener('click', () => {
    const venuDuSite = document.referrer && new URL(document.referrer).origin === location.origin;
    if (venuDuSite && history.length > 1) history.back(); else location.href = 'index.html';
  });

  chargerMetiers().then((metiers) => {
    const vues = new Map();
    for (const m of metiers) if (m.categorie && !vues.has(m.categorie)) vues.set(m.categorie, m.icone || 'fa-solid fa-briefcase');
    $('.categories .zone').insertAdjacentHTML('beforeend', [...vues].map(([c, icone]) =>
      `<a href="recherche.html?categorie=${encodeURIComponent(c)}" ${param('categorie') === c ? 'class="actif"' : ''}><i class="${esc(icone)}"></i>${esc(c)}</a>`).join(''));
  }).catch(console.error);

  // Pastilles : urgences et demandes sans réponse de l'artisan
  if (session.role() === 'artisan') majPastilles();

  $('#langue').addEventListener('click', () => changerLangue(LANGUE === 'ar' ? 'fr' : 'ar'));
}
habiller();

// Un métier sans photo garde son icône
const tuileMetier = (m) => `
  <a class="metier ${m.image_url ? '' : 'sans-photo'}" href="recherche.html?metier=${encodeURIComponent(m.nom)}">
    ${m.image_url ? `<img src="${esc(m.image_url)}" alt="" loading="lazy">` : `<i class="${esc(m.icone || 'fa-solid fa-box-open')}" aria-hidden="true"></i>`}
    <div>${esc(m.nom)}${m.nom_ar ? `<span lang="ar">${esc(m.nom_ar)}</span>` : ''}</div>
  </a>`;

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

