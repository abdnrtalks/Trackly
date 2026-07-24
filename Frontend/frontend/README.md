# Trackly Frontend Only

This package contains the frontend-only version of the project so you can rebuild the backend step by step from your roadmap PDF.

## Included
- index.html
- css/
- js/

## Removed
- Flask backend files
- Selenium scraper files
- scheduler and database Python files

## Notes
- Search now runs locally from the mock catalogue in `js/products.js`.
- Tracking works locally with `localStorage` when the user is not signed in.
- Firebase frontend files are still present, so you can keep or remove auth depending on your rebuild plan.

## Run
Open `index.html` with a local static server, for example:

```bash
python -m http.server 5500
```

Then open `http://localhost:5500`.


Réponse à ta question des 25 résultats

Avec ce qu’on a maintenant, tu ne peux pas forcer 25 juste côté Python, parce que l’API ne t’en donne que 10.

Donc pour avoir plus de 10, il faudra plus tard faire une de ces solutions:

trouver la vraie pagination GraphQL Ouedkniss
ou scraper plusieurs pages autrement
ou utiliser Selenium pour les pages résultats

Mais pas maintenant, sinon on risque de casser tout ce qui marche déjà.
