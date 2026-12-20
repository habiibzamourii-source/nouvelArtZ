// Notifications sur le téléphone, même quand le site est fermé
const alertes = {
  possible: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  iphone: /iPhone|iPad|iPod/.test(navigator.userAgent),

  async abonnement() {
    if (!this.possible) return null;
    const sw = await navigator.serviceWorker.getRegistration();
    return await sw?.pushManager.getSubscription() ?? null;
  },
  async enregistrer(abo) {
    const { endpoint, keys } = abo.toJSON();
    await monAppel('abonner_push', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_langue: LANGUE });
  },
  async activer() {
    if (await Notification.requestPermission() !== 'granted') throw new Error('ALERTES_REFUSEES');
    let cle = await appeler('cle_push', {});
    if (!cle) { await declencherAlertes(); cle = await appeler('cle_push', {}); } // première utilisation
    if (!cle) throw new Error('ALERTES_ABSENTES');
    await navigator.serviceWorker.register('sw.js');
    const sw = await navigator.serviceWorker.ready;
    const octets = Uint8Array.from(atob(cle.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    await this.enregistrer(await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets }));
  },
  async desactiver() {
    const abo = await this.abonnement();
    if (!abo) return;
    await monAppel('desabonner_push', { p_endpoint: abo.endpoint });
    await abo.unsubscribe();
  },

  // Bandeau affiché en haut de l'espace client et de l'espace artisan
  async afficher(zone, promesse) {
    const abo = await this.abonnement().catch(() => null);
    const actif = abo && Notification.permission === 'granted';
    if (actif) this.enregistrer(abo).catch(console.error); // le téléphone suit le compte connecté
    const bandeau = (icone, texte, action = '', classe = '') => `<div class="bandeau-alertes ${classe}"><i class="fa-solid ${icone}"></i><div>${texte}</div>${action}</div>`;
    zone.innerHTML = actif
      ? bandeau('fa-bell', '<strong>Alertes activées sur cet appareil</strong>', '<button class="lien" data-alertes="non">Désactiver</button>', 'actif')
      : !this.possible
        ? bandeau('fa-bell', this.iphone
          ? '<strong>Alertes sur iPhone</strong><p>Dans Safari, touchez Partager puis « Sur l’écran d’accueil ». Ouvrez ensuite ArtizPro depuis cette icône.</p>'
          : '<strong>Ce navigateur ne reçoit pas les alertes</strong><p>Ouvrez le site avec Chrome.</p>')
        : Notification.permission === 'denied'
          ? bandeau('fa-bell-slash', '<strong>Alertes bloquées</strong><p>Autorisez les notifications d’ArtizPro dans les réglages de votre navigateur.</p>')
          : bandeau('fa-bell', `<strong>${promesse}</strong><p>Une notification arrive sur ce téléphone, même quand le site est fermé.</p>`, '<button class="btn btn-plein" data-alertes="oui">Activer les alertes</button>');
    zone.onclick = (e) => {
      const b = e.target.closest('[data-alertes]');
      if (b) pendant(b, async () => {
        try { await (b.dataset.alertes === 'oui' ? this.activer() : this.desactiver()); } catch (err) {
          if (err.message !== 'ALERTES_REFUSEES') { zone.insertAdjacentHTML('beforeend', '<p class="message erreur"></p>'); message(zone.lastElementChild, texteErreur(err), 'erreur'); return; }
        }
        await this.afficher(zone, promesse);
      });
    };
  },
};
