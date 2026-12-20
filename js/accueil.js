(async () => {
  const zone = $('#services');
  try {
    const metiers = await chargerMetiers();
    $('#metiers').innerHTML = metiers.slice(0, 12).map(tuileMetier).join('');
    const champ = $('#recherche'), boite = $('#suggestions');
    const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    champ.addEventListener('input', () => {
      const q = simple(champ.value.trim());
      const trouves = q ? metiers.filter((m) => simple(`${m.nom} ${m.nom_ar ?? ''} ${m.categorie}`).includes(q)).slice(0, 6) : [];
      boite.innerHTML = trouves.map((m) => `<a href="recherche.html?metier=${encodeURIComponent(m.nom)}">${esc(m.nom)}<span>${esc(m.categorie)}</span></a>`).join('');
      boite.hidden = !trouves.length;
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.grande-recherche')) boite.hidden = true; });
    champ.addEventListener('keydown', (e) => { if (e.key === 'Escape') boite.hidden = true; });

    const [services, pros] = await Promise.all([
      appeler('chercher_projets', { p_limite: 60 }),
      appeler('chercher_prestataires', { p_pro: true, p_limite: 6 }),
    ]);
    vitrine(zone, services.filter((s) => s.pro), metiers);
    $('#pros').innerHTML = pros.map((p) => carteProfil(p)).join('');
    $('#blocPros').hidden = !pros.length;
  } catch (e) {
    zone.innerHTML = etatVide('Les services ne se chargent pas', esc(texteErreur(e)));
  }
})();

// Vitrine des Pro : une carte par prestataire, avec un seul de ses services,
// tiré au hasard puis remplacé régulièrement par un autre, comme une publicité.
function vitrine(zone, services, metiers) {
  const melanger = (t) => { for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
  const parPro = new Map();
  for (const s of services) (parPro.get(s.profil_id) ?? parPro.set(s.profil_id, []).get(s.profil_id)).push(s);
  const pubs = melanger([...parPro.values()]).slice(0, 8).map((liste) => ({ liste: melanger(liste), i: 0 }));
  if (!pubs.length) {
    zone.innerHTML = etatVide('Cette place est pour vous', 'Les services des prestataires Pro s’affichent ici, devant tous les visiteurs.', '<a class="btn btn-plein" href="tarifs.html">Voir le pack Pro</a>');
    return;
  }
  const points = (p) => p.liste.length > 1 ? `<span class="points" aria-hidden="true">${p.liste.map((_, k) => `<i class="${k === p.i ? 'actif' : ''}"></i>`).join('')}</span>` : '';
  const carte = (p) => carteService(p.liste[p.i], metiers).replace('<div class="service-image">', `<div class="service-image">${points(p)}`);
  zone.innerHTML = pubs.map((p, n) => `<div class="pub" data-pub="${n}">${carte(p)}</div>`).join('');

  const tournantes = pubs.map((p, n) => n).filter((n) => pubs[n].liste.length > 1);
  if (!tournantes.length) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tour = 0, pause = false;
  zone.addEventListener('pointerenter', () => { pause = true; });
  zone.addEventListener('pointerleave', () => { pause = false; });
  zone.addEventListener('focusin', () => { pause = true; });
  zone.addEventListener('focusout', () => { pause = false; });
  setInterval(() => {
    if (pause || document.hidden) return;
    const n = tournantes[tour++ % tournantes.length], p = pubs[n], boite = zone.querySelector(`[data-pub="${n}"]`);
    p.i = (p.i + 1) % p.liste.length;
    if (calme) { boite.innerHTML = carte(p); return; }
    boite.classList.add('change');
    setTimeout(() => { boite.innerHTML = carte(p); boite.classList.remove('change'); }, 350);
  }, calme ? 9000 : 4000);
}

// Le client connecté retrouve ses demandes dès l'accueil
(async () => {
  if (session.role() !== 'client') return;
  try {
    const demandes = (await monAppel('mes_besoins')).filter((b) => b.en_ligne && b.statut !== 'terminee');
    $('#suivi').innerHTML = demandes.map((b) => `<a class="rappel" href="client.html#demandes"><i class="fa-solid fa-bolt"></i><div><strong>${esc(b.titre)}</strong><span class="petit">${b.statut === 'attribuee' ? 'Artisan choisi' : `${b.reponses.length} réponse${b.reponses.length > 1 ? 's' : ''}`}</span></div><span class="lien">Suivre</span></a>`).join('');
    $('#suivi').hidden = !demandes.length;
  } catch (e) { console.error(e); }
})();
