// Looks. Jeder Look färbt Trikot, Hose und Schuhe in zwei Tönen um; fx gibt Glanz.
export const SKINS = {
  std: { name: 'Original', cost: 0 },
  neon: { name: 'Neonnacht', cost: 250, r: [['#12122e', '#39ffc8'], ['#1a0f34', '#ff3fb4'], ['#12122e', '#f8ff5a']] },
  mono: { name: 'Schwarzweiß', cost: 250, r: [['#0c0c12', '#f4f1ea'], ['#0c0c12', '#8f8f9c'], ['#0c0c12', '#ffffff']] },
  sunset: { name: 'Abendrot', cost: 400, r: [['#4a1244', '#ffb04a'], ['#2a0f3e', '#ff5f6a'], ['#4a1244', '#ffe0a0']] },
  jade: { name: 'Jade', cost: 400, r: [['#06302e', '#8ff0c4'], ['#0a1f2e', '#38b89a'], ['#06302e', '#fff2c8']] },
  chrom: { name: 'Chrom', cost: 900, r: [['#1c2230', '#e8f2ff'], ['#141824', '#9fb4cc'], ['#1c2230', '#ffffff']], fx: 0.7 },
  gold: { name: 'Vergoldet', cost: 1500, r: [['#4a2606', '#ffd75a'], ['#2e1604', '#f0a828'], ['#4a2606', '#fff0a8']], fx: 1 },
};
export const skinOf = (id, s) => SKINS[s] && SKINS[s].r ? SKINS[s] : null;
