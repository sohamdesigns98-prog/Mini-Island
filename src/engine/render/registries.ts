import { createGeneratorRegistry, createPartRegistry } from '../gen/api';
import lamp from '../parts/props/lamp.part';
import { cloud } from '../parts/actors/sky/sky.part';
import sailboat from '../parts/actors/boats/sailboat.part';
import rowboat from '../parts/actors/boats/rowboat.part';
import sail from '../parts/actors/boats/boat-sail.part';
import ring from '../parts/actors/boats/water-ring.part';

// Terrain and buildings are supplied as scene meshes. Only these ambient parts are instanced.
const registry = {
  generators: createGeneratorRegistry([], [], () => {
    throw new Error('Unexpected structure');
  }),
  parts: createPartRegistry([lamp, cloud, sailboat, rowboat, sail, ring], () => {
    throw new Error('Unknown scene part');
  }),
};
export type Registries = typeof registry;
export const registriesFor = () => registry;
