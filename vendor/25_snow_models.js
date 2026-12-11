// ----- snow scenery (from Dustline) -----
const SN_G = [0x1c3f3a, 0x265247, 0x346b58];
for (let i = 0; i < 3; i++) def('snowspruce' + i, { N: 16, col: 2.2, grain: 0.05 }, () => vConifer({ r: 5 + i, h: 26 + i * 5, th: 3, tiers: 5 + i, c: SN_G, seed: 90 + i, snow: 0.62 }));
def('snowpine', { N: 16, col: 2.2, grain: 0.05 }, () => vConifer({ r: 7, h: 26, th: 8, tiers: 3, c: SN_G, seed: 94, snow: 0.7 }));
for (let i = 0; i < 2; i++) def('barebirch' + i, { N: 24, col: 1.5, outline: 'soft' }, () => vBare({ h: 20 + i * 4, seed: 95 + i, birch: 1, snow: 0.3 }));
for (let i = 0; i < 3; i++) def('snowrock' + i, { N: 32, col: 3.5 + i * 1.5 }, () => vRock({ r: 4 + i * 2, h: 3 + i * 1.5, c: [0x6a7078, 0x808690, 0x9aa0aa], seed: 97 + i, snow: 0.85 }));
def('cottage_snow', { N: 96, col: [13, 9], night: true }, (n) => vHouse({ w: 24, d: 16, wallH: 8, roof: 'gable', wall: 0xa8342c, trim: 0xf2efe6, band: 1, roofC: 0x3a3a42, door: 0xf2efe6, chimney: 1, seed: 11, snow: 0.92 }, n));
def('cottage_blue', { N: 96, col: [10, 8], night: true }, (n) => vHouse({ w: 18, d: 14, wallH: 8, roof: 'gable', wall: 0x4a6a8a, trim: 0xf2efe6, band: 1, roofC: 0x3a3a42, door: 0xf2efe6, chimney: 1, seed: 12, snow: 0.92 }, n));
def('snowman', { N: 16, col: 3, knock: true }, () => { const v = new Vox(8, 8, 13); v.ell(4, 4, 3, 3.6, 3.6, 3.2, 0xf4f8fc); v.ell(4, 4, 7.5, 2.7, 2.7, 2.4, 0xf4f8fc); v.ell(4, 4, 10.8, 1.9, 1.9, 1.8, 0xf4f8fc); v.set(4, 6, 11, 0xf08a2c); v.set(3, 5, 11, 0x1b1b20); v.set(5, 5, 11, 0x1b1b20); v.box(2, 2, 12, 6, 6, 13, 0x1b1b20); v.box(3, 3, 12, 5, 5, 13, 0x2a2a30); v.set(4, 6, 8, 0x1b1b20); v.set(4, 6, 6, 0x1b1b20); return v; });
def('icehut', { N: 48, col: [5, 5] }, () => { const v = vHouse({ w: 9, d: 9, wallH: 7, roof: 'gable', wall: 0xd98a2c, roofC: 0x3a3a42, door: 0x5a3a26, floors: 0, snow: 0.9 }, false); return v; });
def('snowpole', { N: 1, col: 1, knock: true, shadow: false }, () => { const v = new Vox(4, 4, 12); v.box(1, 1, 0, 3, 3, 12, (x, y, z) => z > 8 ? 0x1b1b20 : (z > 5 ? 0xf6c62c : 0xf06a1e)); return v; });
def('woodpile', { N: 48, col: [7, 4] }, () => { const v = new Vox(14, 7, 8); v.box(0, 1, 0, 14, 6, 6, (x, y, z) => hashf(x, z, 4) < 0.35 ? 0xd9b98a : 0x7c5838); v.box(0, 0, 6, 14, 7, 7, 0xf4f8fc); v.box(1, 1, 7, 13, 6, 8, 0xf4f8fc); return v; });
def('snowdrift', { N: 24, outline: 'soft', shadow: false }, () => { const v = new Vox(16, 12, 5); v.ell(8, 6, 0, 7.5, 5.5, 4, (x, y, z) => hashf(x, y, 3) < 0.2 ? 0xdfeaf6 : 0xf7fbff); return v; });
