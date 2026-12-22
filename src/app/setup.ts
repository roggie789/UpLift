import { registerGym } from "../screens/gym/register";
import { registerMeta } from "../screens/meta/register";
import { registerHome } from "../screens/home/register";
import { registerSkill } from "../sheets/skillRegister";
import { registerHabits } from "../screens/habits/register";

let done = false;

/**
 * Wire up action handlers in the prototype's click-router priority:
 * "g-" gymAction → "h-" homeAction → skillAction → the habits main switch.
 */
export function setup() {
  if (done) return;
  done = true;
  registerGym();
  registerMeta();
  registerHome();
  registerSkill();
  registerHabits();
}
