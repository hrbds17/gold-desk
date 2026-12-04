# Gold Desk XAUUSD

Dashboard perso pour l'or : graphique, calendrier économique et news via les widgets gratuits TradingView, signaux achat/vente calculés par un moteur de règles (ICT/SMC + indicateurs classiques), lecture du setup par Claude à la demande.

## Structure

- `public/index.html` : la page.
- `public/engine.js` : moteur de signal (sweep, order blocks, FVG, EMA, RSI, MACD, kill zones, plan entrée/stop/TP).
- `api/candles.js` : bougies XAUUSD (source : biquote.io, gratuite, sans clé). Pour changer de source, réécrire `fetchBars()`.
- `api/calendar.js` : prochaines annonces US à fort impact, pour bloquer les signaux juste avant une annonce.
- `api/analyse.js` : appel à l'API Claude.
- `api/telegram.js` : derniers messages d'un canal Telegram public.
- `api/impact.js` : Claude lit ces messages et indique si chaque info est favorable ou non à l'or.

## Déploiement sur Vercel

1. Vercel → Add New → Project → importer ce repo. Framework : Other. Aucun réglage de build.
2. Settings → Environment Variables :
   - `ANTHROPIC_API_KEY` : ta clé API Claude.
   - `DESK_CODE` : un code de ton choix. La page le demande au premier clic sur « Demander une lecture à Claude ». Il empêche quelqu'un d'autre de consommer ta clé.
   - `TELEGRAM_CHANNEL` (optionnel) : pour afficher un autre canal Telegram public que celui par défaut (`actuminuteoff`), nom sans @.
   - `CLAUDE_MODEL` (optionnel) : par défaut `claude-haiku-5-5`.
3. Redéployer après avoir ajouté les variables.

Sans ces variables, tout fonctionne sauf la lecture Claude.

## Tests

`npm test` vérifie le moteur et les fonctions avec des données simulées.

## Réglages et score d'entrée

- Bouton « Réglages » en haut : choix des unités de temps favorites (M1, M3, M5, M15, M30, H1, H4, Jour) et des lots prédéfinis. Le M3 est reconstruit à partir du M1.
- Chaque trade proposé porte un score d'entrée sur 7 : tendance de fond, structure, prise de liquidité, zone OB/FVG, discount/premium, momentum, kill zone.
- Sur chaque carte, le lot est modifiable et le risque en dollars est recalculé (1 lot = 100 onces).

## Gestion du risque

- Mode Auto (par défaut) : l'app calcule le lot à partir du capital et du risque par trade réglés dans Réglages → Risque, et bloque un trade si le stop est trop large pour le capital, si trop de trades sont déjà ouverts ou si la perte max du jour est atteinte. Le capital suit les résultats des trades terminés.
- Mode Manuel : lot libre, aucune limite.
- L'app ne passe aucun ordre : elle calcule et suit, les ordres se passent chez le broker.

## Journal et backtest

- « Je prends ce trade » sur une carte l'ajoute à « Mes trades ». L'app suit ensuite l'entrée, le stop et les objectifs avec les bougies. Le journal est enregistré dans le navigateur : il n'est pas partagé entre tes appareils.
- « Lancer le backtest » rejoue les règles sur l'historique disponible et compare « toutes les entrées » à « tendance uniquement ». L'historique est court au départ et s'allonge à chaque ouverture de l'app.

## Limites

- Les signaux sont indicatifs : règles fixes, non backtestées.
- Les bougies viennent de biquote.io, pas de ton broker : de petits écarts de prix avec Vantage sont normaux.
- Les niveaux du signal s'affichent sur le mini graphique, pas sur le widget TradingView (il n'accepte pas de tracés externes).
