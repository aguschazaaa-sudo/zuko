// Tests de lo puro de la cotización de envío (ADR 021). Cada rechazo, con su control.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aPesos, claveDe, costoElegido, leerCp, nombrar, sinAConvenir } from './cuentas.ts';

test('el código postal: cuatro números o el formato largo', () => {
  assert.equal(leerCp('5000'), '5000');
  assert.equal(leerCp(' 5000 '), '5000');
  assert.equal(leerCp('X5000ABC'), '5000');
  assert.equal(leerCp('b1640'), '1640');
});

test('lo que no es un código postal se rechaza', () => {
  for (const mal of ['', '500', '50000', '0500', 'cinco', '5000AB', '50 cm']) assert.equal(leerCp(mal), null, mal);
});

test('la clave cambia con el código, la cantidad o la pieza, y no con el orden', () => {
  const a = { productoId: 'a', varianteId: 'unica', cantidad: 1 };
  const b = { productoId: 'b', varianteId: 'unica', cantidad: 1 };
  assert.equal(claveDe('5000', [a, b]), claveDe('5000', [b, a]));
  assert.notEqual(claveDe('5000', [a]), claveDe('1425', [a]));
  assert.notEqual(claveDe('5000', [a]), claveDe('5000', [{ ...a, cantidad: 2 }]));
  assert.notEqual(claveDe('5000', [a]), claveDe('5000', [a, b]));
});

test('el motivo no ofrece «a convenir», y el resto queda igual', () => {
  assert.equal(sinAConvenir('Todavía no se puede calcular ese envío: elegí «a convenir».'), 'Todavía no se puede calcular ese envío.');
  assert.equal(
    sinAConvenir('No tenemos precio de envío para ese código postal. Revisalo, o elegí «a convenir».'),
    'No tenemos precio de envío para ese código postal. Revisalo.',
  );
  assert.equal(
    sinAConvenir('Lo que llevás no entra en una sola caja: elegí «a convenir» y lo coordinamos.'),
    'Lo que llevás no entra en una sola caja.',
  );
  assert.equal(sinAConvenir('Otra cosa.'), 'Otra cosa.');
});

test('se paga lo elegido: a domicilio, o la sucursal marcada', () => {
  const retiros = [
    { id: 'a', adherido: true, nombre: 'A', direccion: 'x', horario: 'x', costo: 100 },
    { id: 'b', adherido: false, nombre: 'B', direccion: 'x', horario: 'x', costo: 200 },
  ];
  assert.equal(costoElegido({ domicilio: 300, retiros }, 'domicilio', 'a'), 300);
  assert.equal(costoElegido({ domicilio: 300, retiros }, 'retiro', 'b'), 200);
  assert.equal(costoElegido({ domicilio: 300, retiros }, 'retiro', null), null);
  assert.equal(costoElegido({ domicilio: null, retiros }, 'domicilio', null), null);
});

test('los nombres de sucursal dejan de gritar', () => {
  assert.equal(nombrar('MONSERRAT (AV BELGRANO)'), 'Monserrat (Av Belgrano)');
  assert.equal(nombrar('SAN MARTÍN'), 'San Martín');
});

test('los centavos se redondean para arriba', () => {
  assert.equal(aPesos(1470206), 14703);
  assert.equal(aPesos(1470200), 14702);
});
