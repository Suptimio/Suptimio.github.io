import ants from "./ants.js";
import birds from "./birds.js";
import capsule from "./capsule.js";
import cave from "./cave.js";
import core from "./core.js";
import fungus from "./fungus.js";
import kite from "./kite.js";
import land from "./land.js";
import machine from "./machine.js";
import meadow from "./meadow.js";
import metro from "./metro.js";
import roots from "./roots.js";
import sky from "./sky.js";
import strata from "./strata.js";
import water from "./water.js";

// Von hinten nach vorn. Eine Szene ist eine Funktion (world, box) und gibt zurück, was sie kann:
// top, bottom: wo sie liegt. paint(ctx): was still steht. step(dt): was sich ändert. draw(ctx): was sich bewegt. poke(x, y): angetippt.
// make.scene: Name des Platzes im HTML (data-scene), fehlt der, gibt es die Szene nicht.
export const SCENES = [strata, sky, land, roots, kite, meadow, ants, metro, fungus, machine, cave, water, core, birds, capsule];
