(async () => {
  const choix = $('#metier'), liste = $('#liste'), boutons = $('#depannages');
  $('#publication').hidden = session.role() === 'artisan';
  // Métiers de dépannage trouvés dans votre catalogue
  const DEPANNAGE = [[/plomb/i, 'fa-faucet-drip'], [/serrur/i, 'fa-key'], [/[ée]lectric/i, 'fa-bolt'], [/chauff/i, 'fa-fire-flame-simple'], [/clim|froid/i, 'fa-snowflake'], [/vitr/i, 'fa-window-maximize'], [/d[ée]bouch/i, 'fa-toilet'], [/m[ée]canic|d[ée]pannage auto/i, 'fa-car-burst']];
  try {
    const metiers = await chargerMetiers();
    await remplirMetiers(choix, 'Tous les métiers');
    boutons.innerHTML = DEPANNAGE.flatMap(([motif, icone]) => metiers.filter((m) => motif.test(m.nom)).map((m) =>
      `<button type="button" data-metier="${esc(m.nom)}" aria-pressed="false"><i class="fa-solid ${icone}"></i> <span>${esc(m.nom)}</span></button>`)).join('');
  } catch (e) { console.error(e); }
  async function charger() {
    const metier = choix.value;
    boutons.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.metier === metier));
    $('#publier').href = 'besoin.html?urgent=1' + (metier ? '&metier=' + encodeURIComponent(metier) : '');
    try {
      const artisans = await appeler('chercher_prestataires', { p_metier: metier || null, p_urgence: true, p_limite: 30 });
      if (metier !== choix.value) return;
      liste.innerHTML = artisans.map((p) => carteProfil(p, true)).join('')
        || '<div class="vide"><i class="fa-solid fa-bolt"></i><h3>Personne n’est libre tout de suite</h3><p class="gris">Publiez votre urgence ci-dessous : les artisans du métier la verront.</p></div>';
    } catch (e) { liste.innerHTML = etatVide('La recherche a échoué', esc(texteErreur(e))); }
  }
  choix.addEventListener('change', charger);
  boutons.addEventListener('click', (e) => {
    const b = e.target.closest('[data-metier]');
    if (b) { choix.value = choix.value === b.dataset.metier ? '' : b.dataset.metier; charger(); }
  });
  liste.addEventListener('click', (e) => { const a = e.target.closest('[data-profil]'); if (a) compter(a.dataset.profil, a.dataset.contact); });
  charger();
})();
