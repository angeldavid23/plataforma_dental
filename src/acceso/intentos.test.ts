import { expect, it } from 'vitest';
import { comoReloj, ESPERA_MS, esperaRestante, sumarFallo, vigentes } from './intentos';

const T = 1_000_000_000;
const nada = { fallos: 0, ultimo: 0 };

it('bloquea al tercer fallo durante 15 minutos', () => {
  let i = sumarFallo(nada, T);
  i = sumarFallo(i, T + 1000);
  expect(esperaRestante(i, T + 1000)).toBe(0);
  i = sumarFallo(i, T + 2000);
  expect(esperaRestante(i, T + 2000)).toBe(ESPERA_MS);
  expect(esperaRestante(i, T + 2000 + ESPERA_MS)).toBe(0);
});

it('empieza de nuevo al pasar la espera o si el reloj retrocede', () => {
  const i = { fallos: 3, ultimo: T };
  expect(sumarFallo(i, T + ESPERA_MS).fallos).toBe(1);
  expect(vigentes(i, T - 5).fallos).toBe(0);
});

it('muestra el tiempo restante', () => {
  expect(comoReloj(ESPERA_MS)).toBe('15:00');
  expect(comoReloj(61_500)).toBe('1:02');
});
