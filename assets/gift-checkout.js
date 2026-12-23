/* TUFTLAB — configuration de paiement des bons cadeaux.
 * Ce fichier ne contient JAMAIS de clé secrète Stripe.
 * off : les formulaires existants restent utilisables.
 * test : les deux liens Stripe de test doivent être renseignés.
 * live : activer uniquement après validation complète de la mise en service.
 */
(function () {
  'use strict';
  const config = {
    mode: 'off',
    currency: 'EUR',
    offers: {
      complet: { cents: 18000, test: '', live: '' },
      initiation: { cents: 9500, test: '', live: '' }
    }
  };
  function validLink(raw, mode) {
    if (typeof raw !== 'string' || !raw) return false;
    try {
      const url = new URL(raw);
      if (url.protocol !== 'https:' || url.hostname !== 'buy.stripe.com' ||
          url.port || url.username || url.password || url.search || url.hash ||
          !/^\/[A-Za-z0-9_]+$/.test(url.pathname)) return false;
      const isTest = url.pathname.indexOf('/test_') === 0;
      return mode === 'test' ? isTest : mode === 'live' && !isTest;
    } catch (e) { return false; }
  }
  const mode = config.mode;
  if (mode !== 'test' && mode !== 'live') return;
  if (!Object.values(config.offers).every(function (offer) {
    return validLink(offer[mode], mode);
  })) return;
  const links = Array.from(document.querySelectorAll('[data-checkout-offer]'));
  if (!links.length || links.some(function (link) {
    const offer = config.offers[link.dataset.checkoutOffer];
    return !offer || Number(link.dataset.checkoutCents) !== offer.cents;
  })) return;
  links.forEach(function (link) {
    const offer = config.offers[link.dataset.checkoutOffer];
    link.href = offer[mode];
    link.dataset.checkoutActive = 'true';
    link.textContent = mode === 'test' ? 'Tester le paiement (sans débit réel)' : link.dataset.checkoutLabel;
  });
  document.querySelectorAll('[data-checkout-online-text]').forEach(function (el) {
    el.textContent = mode === 'test' ? 'Mode test : aucun débit réel. Les bons cadeaux ne sont pas émis.' :
      el.dataset.checkoutOnlineText;
  });
})();
