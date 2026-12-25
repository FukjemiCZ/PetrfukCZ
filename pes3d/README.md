# 3D pes

Model psa vytvořený podle fotek. Web používá hotový soubor `../js/pes3d.js`, tahle složka je potřeba jen při úpravách.

- `model.py`, `model2.py`: tvar těla, barvy, délka a směr srsti. Výsledek uloží do `mesh.pkl`.
- `anim.py`: kostra a pohyby `stoji`, `jde`, `bezi`, `sedi`, `lezi`. Uloží `pes.glb`.
- `js/pes3d.js`: vykreslení a jednotlivé chlupy, `js/web.js`: chování na stránce.
- `snimky.js`: snímky modelu, ze kterých jsou obrázky v `../assets/img/pes/`.

```sh
pip install numpy scikit-image fast-simplification
npm install
npm run model   # tvar a pohyby do pes.glb
npm run web     # složí ../js/pes3d.js
```
