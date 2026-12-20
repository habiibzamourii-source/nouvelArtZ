// « Mes demandes » dans l'espace client : comparer les réponses, choisir, terminer
let mesDemandes = [];
const ETAPES = ['Publiée', 'Réponses', 'Artisan choisi', 'Terminée'];
const etape = (b) => b.statut === 'terminee' ? 3 : b.statut === 'attribuee' ? 2 : b.reponses.length ? 1 : 0;

const carteReponse = (b, r) => `<article class="reponse ${b.artisan_choisi === r.compte ? 'choisie' : ''}">
    <a class="vendeur" href="profil-prestataire.html?id=${r.compte}">${avatar(r)}<span><strong>${esc(r.nom_entreprise)}</strong></span>${badgePro(r)}${etoiles(r)}</a>
    <div class="offre"><strong>${prixReponse(r.prix)}</strong><span>${esc(r.quand)}</span></div>
    ${r.message ? `<p class="texte petit">${esc(r.message)}</p>` : ''}
    ${b.statut === 'terminee' ? '' : `<div class="actions">${b.statut === 'ouverte' ? `<button class="btn btn-plein" data-choisir="${r.id}">Choisir cet artisan</button>` : ''}
      <a class="btn" href="tel:+216${r.telephone}"><i class="fa-solid fa-phone"></i> <span>${telTexte(r.telephone)}</span></a><a class="btn" target="_blank" rel="noopener" href="${lienWhatsapp('216' + r.telephone, `Bonjour, vous avez répondu à mon urgence sur ArtizPro : « ${b.titre} ».`)}"><i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span></a></div>`}
  </article>`;

// À qui la demande a été transférée
const destinataires = (b) => {
  const liste = b.destinataires;
  if (!liste.length) return '<p class="message info">Aucun artisan de ce métier n’est encore inscrit. Essayez un métier proche ou cherchez sur le site.</p>';
  const recus = liste.filter((d) => new Date(d.envoyer_le) <= new Date());
  return `<details class="transfert" ${param('publiee') ? 'open' : ''}><summary>Transférée à ${recus.length} artisan${recus.length > 1 ? 's' : ''} sur ${liste.length}</summary>
    <ul>${liste.map((d) => `<li>${avatar(d)}<a href="profil-prestataire.html?id=${d.compte}">${esc(d.nom_entreprise)}</a>${badgePro(d)}<span class="lieu petit">${d.vu ? 'Vue' : new Date(d.envoyer_le) <= new Date() ? 'Envoyée' : `Envoi dans ${attente(d.envoyer_le)}`}</span></li>`).join('')}</ul></details>`;
};

const carteMaDemande = (b) => {
  const visibles = b.statut === 'ouverte' ? b.reponses : b.reponses.filter((r) => r.compte === b.artisan_choisi);
  return `<article class="ma-demande">
    <div class="titre-ligne" style="margin:0"><h3>${esc(b.titre)}</h3><span class="dispo ${b.urgent ? 'urgent' : ''}">${DELAIS[b.delai]}</span></div>
    <p class="petit gris"><span>${esc(b.metier)}</span>${b.quartier ? `, <span>${esc(b.quartier)}</span>` : ''}, <span>${dateTexte(b.cree_le)}</span></p>
    <ol class="suivi-etapes">${ETAPES.map((t, i) => `<li class="${i <= etape(b) ? 'fait' : ''}" ${i === etape(b) ? 'aria-current="step"' : ''}>${t}</li>`).join('')}</ol>
    ${b.statut === 'ouverte' ? (b.en_ligne ? destinataires(b) : '<p class="message info">Votre urgence n’est plus en ligne.</p>') : ''}
    ${b.statut === 'attribuee' ? '<p class="message">Artisan choisi. Les autres ne voient plus votre urgence ni votre numéro.</p>' : ''}
    ${b.statut === 'ouverte' && b.en_ligne && !visibles.length && b.destinataires.length ? '<p class="message info">Pas encore de réponse. Cette page se met à jour toute seule.</p>' : ''}
    ${visibles.length > 1 ? '<h4>Comparez les réponses</h4>' : ''}${visibles.map((r) => carteReponse(b, r)).join('')}
    <details><summary>Voir ce que j’ai écrit</summary><p class="texte">${esc(b.description)}</p></details>
    <div class="actions">
      ${b.statut === 'attribuee' ? `<button class="btn btn-vert" data-terminer="${b.id}" data-avis="${b.reponses.some((r) => r.compte === b.artisan_choisi && r.pro) ? 1 : 0}">Le travail est fini</button><button class="btn" data-rouvrir="${b.id}">L’artisan n’est pas venu</button>` : ''}
      ${b.statut === 'ouverte' && b.urgent ? '<a class="btn btn-contour" href="urgence.html">Appeler un artisan disponible</a>' : ''}
      <button class="btn" data-fermer="${b.id}">Supprimer</button></div>
    ${b.note_donnee ? `<p class="petit"><span>Votre note :</span> <strong>${b.note_donnee}/5</strong></p>` : ''}
  </article>`;
};

async function listeMesDemandes() {
  mesDemandes = await monAppel('mes_besoins');
  return `<div class="titre-ligne"><h2>Mes urgences</h2></div>
    ${param('publiee') && mesDemandes.length ? '<div class="guide"><h2>Urgence publiée. Et maintenant ?</h2><ol class="qui"><li>Elle est transférée aux artisans du métier, les Pro en premier.</li><li>Ils répondent ici avec un prix et une heure, ou vous appellent.</li><li>Comparez les prix et les avis, puis choisissez un artisan.</li><li>Quand le travail est fini, confirmez-le et donnez votre avis.</li></ol></div>' : ''}
    ${mesDemandes.map(carteMaDemande).join('') || '<div class="vide"><i class="fa-solid fa-bolt"></i><h3>Aucune urgence en cours</h3><p class="gris">Décrivez votre problème : les artisans du métier vous répondent avec un prix.</p><a class="btn btn-plein" href="besoin.html">Publier une urgence</a></div>'}`;
}
