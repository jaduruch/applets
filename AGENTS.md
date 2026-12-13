# UI-Konventionen

- Verwende für alle Schieberegler die gemeinsame Komponente `src/lib/components/RangeSlider.svelte`, wie auf der Bubble-Sort-Seite (`src/routes/sorting-algorithm-visualisation/+page.svelte`).
- Behalte deren Design bei: dünne Schiene, Fortschritt in der Akzentfarbe, runder Griff und sichtbarer Tastaturfokus. Erstelle keine abweichenden nativen Slider-Styles pro Seite.
- Vergib pro Slider eine eindeutige ID und eine aussagekräftige Beschriftung. Nutze `valueText`, wenn Einheit oder Darstellung vom Zahlenwert abweichen.
