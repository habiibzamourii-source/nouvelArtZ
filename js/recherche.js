(async () => {
  const PAR_PAGE = 12;
  const liste = $('#liste'), plus = $('#plus'), form = $('#filtres');
  let type = param('type') === 'profils' ? 'profils' : 'services';
  let debut = 0, metiers = [], demande = 0;
  let urgence = param('urgence') === '1';
  form.urgence.checked = urgence;
  const q = param('q')?.trim() || null, categorie = param('categorie');

  try {
    metiers = await chargerMetiers();
    await remplirMetiers(form.metier, 'Tous');
  } catch (e) { console.error(e); }
  for (const nom of ['metier', 'prix', 'tri']) if (param(nom)) form[nom].value = param(nom);

  async function charger(suite = false) {
    const numero = ++demande;
    debut = suite ? debut + PAR_PAGE : 0;
    const f = { metier: form.metier.value || null };
    const url = new URLSearchParams();
    const etat = { q, categorie, ...f, type: type === 'profils' ? type : null, urgence: urgence ? '1' : null, prix: form.prix.value, tri: form.tri.value };
    for (const [k, v] of Object.entries(etat)) if (v) url.set(k, v);
    history.replaceState(null, '', 'recherche.html' + (url.size ? '?' + url : ''));

    document.querySelectorAll('[data-type]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === type));
    $('#danger').hidden = !urgence;
    document.querySelectorAll('[data-services]').forEach((l) => { l.hidden = type === 'profils'; });
    $('#titre').textContent = q ? `Résultats pour « ${q} »` : f.metier || categorie || (urgence ? 'Disponibles maintenant' : null) || (type === 'profils' ? 'Prestataires' : 'Tous les services');

    try {
      const lignes = type === 'profils'
        ? await appeler('chercher_prestataires', { p_texte: q, p_metier: f.metier, p_urgence: urgence, p_limite: 60 })
        : await appeler('chercher_projets', {
            p_texte: q, p_categorie: categorie, p_metier: f.metier,
            p_prix_max: form.prix.value ? Number(form.prix.value) : null, p_tri: form.tri.value || 'pertinence',
            p_limite: PAR_PAGE, p_debut: debut, p_urgence: urgence,
          });
      if (numero !== demande) return;
      const total = type === 'profils' ? lignes.length : Number(lignes[0]?.total ?? 0);
      const html = lignes.map((l) => type === 'profils' ? carteProfil(l, urgence) : carteService(l, metiers)).join('');
      if (suite) liste.insertAdjacentHTML('beforeend', html);
      else {
        $('#total').textContent = total ? `${total} ${type === 'profils' ? 'prestataire' : 'service'}${total > 1 ? 's' : ''}` : '';
        liste.innerHTML = html || (urgence ? etatVide('Personne n’est disponible tout de suite', 'Publiez votre urgence : les prestataires du métier la verront.', '<a class="btn btn-plein" href="besoin.html?urgent=1">Publier une urgence</a>') : etatVide('Aucun résultat', 'Essayez un autre mot, retirez un filtre ou publiez une urgence.', '<a class="btn btn-plein" href="besoin.html">Publier une urgence</a>'));
      }
      plus.hidden = type === 'profils' || debut + PAR_PAGE >= total;
    } catch (e) {
      if (numero === demande) liste.innerHTML = etatVide('La recherche a échoué', esc(texteErreur(e)));
    }
  }

  form.addEventListener('change', () => { urgence = form.urgence.checked; charger(); });
  liste.addEventListener('click', (e) => { const a = e.target.closest('[data-profil]'); if (a) compter(a.dataset.profil, a.dataset.contact); });
  form.addEventListener('submit', (e) => e.preventDefault());
  plus.addEventListener('click', () => pendant(plus, () => charger(true)));
  document.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => { type = b.dataset.type; charger(); }));
  charger();
})();
