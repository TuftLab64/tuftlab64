# TUFTLAB — mise en service des commandes en ligne (janvier 2027)

**Brouillon technique, ne pas déployer sur GitHub Pages et ne pas activer les paiements réels avant validation.** La branche principale reste inchangée.

## Phase 1 : bons cadeaux
- Initiation : 95 EUR, 3 h.
- Tufting & finitions : 180 EUR, deux séances de 3 h à 3 h 30.
- Les cartes et FAQ existantes sont conservées. Deux liens Stripe Payment Links publics seront configurés dans `assets/gift-checkout.js`. Aucun lien fictif, aucune clé API dans le navigateur.
- Mode `off` : formulaires de contact existants. Mode `test` : sandbox Stripe, aucun vrai débit. Mode `live` : uniquement après validation de la mise en service.
- Créer les produits et prix correspondants dans Stripe, limiter la première version à une unité par commande si nécessaire, activer les reçus, et définir les conditions et le délai d'émission avant paiement.
- Vérifier les prix sur la page Stripe elle-même : la vérification locale des données affichées ne valide pas les montants réellement configurés chez Stripe.
- Dans la première version, Stripe envoie son reçu, TUFTLAB personnalise et émet le bon après vérification du paiement. Ne pas promettre l'émission automatique avant que l'automatisation soit construite, testée, et validée.

## Phase 2 : émission automatique
- Créer une destination d'événements Stripe sur un serveur, vérifier cryptographiquement la signature et l'état payé des sessions.
- Utiliser l'identifiant de session comme clé de déduplication, rendre l'émission du bon idempotente, gérer les erreurs et les remboursements.
- Mettre en place un parcours de personnalisation respectueux de la confidentialité (pas de données personnelles sensibles dans les champs Stripe personnalisés).
- Connecter le système à l'outil de gestion existant après validation de sa structure, sans altérer les anciens bons ni les données de stock.
- Envoyer le bon au client et conserver un statut d'envoi. Le retour navigateur après paiement ne prouve pas l'encaissement.
- Vérifier le traitement des paiements réussis, abandonnés, refusés et des événements dupliqués.

## Phase 3 : réservations
- Nécessite un calendrier faisant autorité et un système de contrôle de disponibilité côté serveur, pas un simple compteur dans le navigateur.
- Réserver des places atomiquement, gérer l'expiration des réservations provisoires et les doubles commandes.
- Pour le process complet, associer les deux demi-journées à une réservation indivisible.
- Maximum 4 participants par créneau, décompter les réservations déjà confirmées avant ouverture.
- Valider les règles d'acompte, de solde, de report et d'annulation avant activation. Garder les demandes manuelles tant que cette phase n'est pas prête.

## Avant mise en ligne
1. Ouvrir/vérifier le compte Stripe de l'activité avec les informations officielles.
2. Choisir et valider un hébergement adapté au commerce en ligne ; GitHub Pages limite cet usage.
3. Vérifier les mentions légales, CGV, médiation, conditions de rétractation applicables, confidentialité, délai de remise et confirmation des commandes.
4. Tester les deux formules avec les liens sandbox sur ordinateur et mobile, y compris les annulations et la continuité des formulaires.
5. Contrôler les prix sur l'ensemble des pages et sur Stripe.
6. Valider le flux de confirmation, l'émission des bons et la gestion des places avant d'annoncer l'automatisation.
7. Obtenir l'accord pour déployer le site et activer les vrais liens. Ne jamais publier les liens sandbox aux clients.

Références : 
- https://docs.stripe.com/payment-links
- https://docs.stripe.com/webhooks
- https://docs.github.com/fr/pages/getting-started-with-github-pages/github-pages-limits
- https://entreprendre.service-public.gouv.fr/vosdroits/F23455
- https://entreprendre.service-public.gouv.fr/vosdroits/F33527
