/* تجميع العالم: المجسمات الثابتة، والمحل اللي بيتغير، وحدود التصادم وأماكن التفاعل. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const U = CS.U;

  G.createWorld = (renderer, atlas) => {
    const P = G.Props, Shop = G.Shop;
    const street = P.area(atlas);
    G.Street.ground(street);
    G.Street.north(street);
    G.Street.south(street);
    G.Street.skyline(street);
    Shop.front(street);
    const streetMesh = renderer.mesh(street.b.meshes());
    const shutter = (open) => { const b = G.builder(); Shop.shutter(b, open); return renderer.mesh(b.meshes()); };
    const shutters = { open: shutter(true), closed: shutter(false) };

    let shop = null, shopMesh = null, sig = null;
    let stations = new Map();
    const W = {
      colliders: [], interact: [], meshes: [], lights: [],
      level: 1, back: -15, shopLit: false,
      get stations() { return stations; },

      update(s) {
        const key = Shop.signature(s);
        if (key !== sig) {
          sig = key;
          const data = {
            shop: s.shop.name,
            prices: Object.entries(CS.DATA.categories).map(([k, c]) => [c.name, U.money(s.shop.prices[k])]),
            credit: s.shop.policy.credit
          };
          const redraw = { shop: 'sign_shop', prices: 'prices', credit: 'credit' };
          for (const [k, entry] of Object.entries(redraw)) {
            if (JSON.stringify(atlas.data[k]) !== JSON.stringify(data[k])) { atlas.data[k] = data[k]; atlas.redraw(entry); }
          }
          renderer.free(shopMesh);
          shop = P.area(atlas);
          Shop.interior(shop, s);
          shopMesh = renderer.mesh(shop.b.meshes());
        }
        renderer.setAtlas(atlas);
        W.level = s.shop.level;
        W.back = Shop.BACK[s.shop.level];
        const power = !CS.Events.powerDown(s);
        const inShop = CS.Life.playerAtShop(s);
        W.shopLit = power && (s.shop.open || inShop || CS.Life.employeeOnDuty(s));

        stations = Shop.assign(s);
        const colliders = street.colliders.concat(shop.colliders);
        const interact = street.interact.concat(shop.interact);
        if (!s.shop.open) {
          colliders.push({ x0: -1.1, z0: -6.14, x1: 2.2, z1: -6.0, h: 2.7, wall: true, shutter: true });
          interact.push({ kind: 'shutter', x0: -2.2, y0: 0.1, z0: -6.25, x1: 2.2, y1: 2.7, z1: -5.9, pick: 1 });
        }
        s.devices.forEach((d, i) => {
          const slot = stations.get(d.id);
          if (!slot) return;
          const st = Shop.station(slot, d);
          const con = d.kind === 'console';
          const desk = con ? Shop.rect(st, -0.65, 1.45, 0.65, 1.95) : Shop.rect(st, -0.6, 0.36, 0.6, 1.1);
          colliders.push(Object.assign(desk, { h: 0.9, device: d.id }));
          colliders.push(Object.assign(Shop.rect(st, -0.27, -0.27, 0.27, 0.27), { h: 0.9, device: d.id, chair: true }));
          const box = Shop.rect(st, -0.68, -0.38, 0.68, con ? 1.98 : 1.12);
          interact.push(Object.assign(box, { kind: 'device', y0: 0.3, y1: con ? 1.75 : 1.5, pick: 100 + i, data: d.id }));
        });
        /* الأماكن الفاضية */
        const taken = new Set(Array.from(stations.values(), (x) => x.key));
        const free = CS.Devices.slots(s) - s.devices.length;
        if (free > 0) {
          const spots = Shop.layout(s.shop.level).filter((x) => !taken.has(x.key));
          spots.slice(0, Math.min(free, 3)).forEach((sl) => {
            const box = Shop.rect(sl, -0.6, -0.2, 0.6, 1.0);
            interact.push(Object.assign(box, { kind: 'empty_slot', y0: 0.05, y1: 0.5, pick: 99, data: sl.key }));
          });
        }
        W.emptySlots = free > 0 ? Shop.layout(s.shop.level).filter((x) => !taken.has(x.key)).slice(0, Math.min(free, 3)) : [];
        W.colliders = colliders;
        W.interact = interact;
        W.meshes = [streetMesh, shopMesh, s.shop.open ? shutters.open : shutters.closed];
        W.lights = street.lights.concat(shop.lights, Shop.lamps(s.shop.level).map(([x, z]) => ({ x, y: 2.75, z, r: 5.6, color: [0.62, 0.6, 0.54], indoor: true, group: 'shop' })));
      }
    };
    return W;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
