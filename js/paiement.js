(async () => {
  const zone = $('#contenu');
  const finPro = (d) => d ? `jusqu’au ${dateTexte(d)}` : 'sans date de fin';
  try {
    const profil = await monProfil();
    if (profil.pro) $('#titre').textContent = 'Prolonger le pack Pro';
    zone.innerHTML = `${profil.pro ? `<p class="message" style="margin-bottom:20px">Votre pack Pro est actif ${finPro(profil.pro_jusqu_au)}.</p>` : ''}
      <form class="formulaire"><div class="message erreur" role="alert" hidden></div>
        <p>1. Écrivez-nous pour régler ${CFG.prixPro} DT. Vous recevrez un ID Payé.</p>
        <a class="btn btn-vert" target="_blank" rel="noopener" href="${lienWhatsapp(CFG.whatsapp, `Bonjour, je souhaite le pack Pro ArtizPro (${CFG.prixPro} DT) pour le compte ${telTexte(profil.telephone)}.`)}"><i class="fa-brands fa-whatsapp"></i> Demander mon ID Payé</a>
        <label class="champ"><span>2. Saisissez votre ID Payé</span><input name="code" required maxlength="80" autocomplete="off"></label>
        <button class="btn btn-plein">Activer le pack Pro</button></form>`;
    const f = $('form', zone);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      pendant($('button', f), async () => {
        try {
          const r = await monAppel('utiliser_id_paye', { p_code: f.code.value.trim() });
          if (r.erreur) throw new Error(r.erreur);
          zone.innerHTML = `<div class="formulaire"><p class="message">Votre pack Pro est actif ${finPro(r.pro_jusqu_au)}.</p><a class="btn btn-plein" href="espace.html">Aller à mon espace</a></div>`;
        } catch (err) { message($('.message', f), texteErreur(err), 'erreur'); }
      });
    });
  } catch (e) { zone.innerHTML = `<p class="message erreur">${esc(texteErreur(e))}</p>`; }
})();
