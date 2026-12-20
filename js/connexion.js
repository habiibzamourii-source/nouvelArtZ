(() => {
  const form = $('#formulaire'), info = $('#info');
  // Seules les pages de ce site sont acceptées comme destination
  const suite = /^[a-z-]+\.html([?#].*)?$/.test(param('suite') ?? '') ? param('suite') : null;
  const continuer = () => location.replace(suite ?? session.espace());
  if (session.role()) continuer();
  $('#oubli').href = lienWhatsapp(CFG.whatsapp, 'Bonjour, j’ai oublié mon mot de passe ArtizPro. Mon numéro de compte est : ');
  $('#voir').addEventListener('click', (e) => {
    const b = e.currentTarget, visible = form.motdepasse.type === 'password';
    form.motdepasse.type = visible ? 'text' : 'password';
    b.setAttribute('aria-pressed', visible);
    b.setAttribute('aria-label', T(visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'));
    $('i', b).className = 'fa-solid ' + (visible ? 'fa-eye-slash' : 'fa-eye');
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tel = lireTelephone(form.telephone.value);
    if (!tel) return message(info, 'Saisissez un numéro tunisien à 8 chiffres.', 'erreur');
    if (!form.motdepasse.value) return message(info, 'Saisissez votre mot de passe.', 'erreur');
    await pendant($('button', form), async () => {
      try {
        const r = await appeler('se_connecter', { p_telephone: tel, p_password: form.motdepasse.value });
        if (r.erreur) throw new Error(r.erreur);
        session.ouvrir(r);
        continuer();
      } catch (err) { message(info, texteErreur(err), 'erreur'); }
    });
  });
})();
