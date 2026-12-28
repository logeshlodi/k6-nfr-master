/*
Lesson 31 - The four custom metric types side by side

  Counter  adds up             pizzas ordered, retries (lesson 17)
  Gauge    keeps the latest    ingredients on the last pizza, queue length
           (and its min/max)
  Rate     share of true       vegetarian pizzas, errors (lesson 05b)
  Trend    statistics          time to cook, calories (lesson 06)

Each can have a threshold, and tags on add() let a threshold look at part
of the data only ({diet:vegetarian}). Trend("name", true) marks values as
times, so the summary prints them in ms.

Run it:
  k6 run tests/31-custom-metrics.js

New in December 2026 (coverage round): lessons 05b, 06 and 17 used Rate,
Trend and Counter; Gauge was only used for Prometheus in lesson 25.
*/

import http from "k6/http";
import { check } from "k6";
import { Counter, Gauge, Rate, Trend } from "k6/metrics";
import { DEMO_TOKEN, url } from "../env.js";

const pizzasOrdered = new Counter("pizzas_ordered");
const lastToppings = new Gauge("last_pizza_toppings");
const vegetarianShare = new Rate("vegetarian_pizzas");
const caloriesPerSlice = new Trend("calories_per_slice");
const recommendTime = new Trend("recommend_time", true);

export const options = {
  vus: 2,
  iterations: 8,
  thresholds: {
    checks: ["rate==1.0"],
    pizzas_ordered: ["count>0"],
    last_pizza_toppings: ["value<=6"], // never more toppings than we allowed
    vegetarian_pizzas: ["rate>=0"], // information only: any share is fine
    // A threshold on part of the data: only the values added with the tag diet=vegetarian.
    "calories_per_slice{diet:vegetarian}": ["avg>0"],
    recommend_time: ["p(95)<500"],
  },
};

export default function () {
  const vegetarian = __ITER % 2 === 0;
  const res = http.post(
    url("/api/pizza"),
    JSON.stringify({
      maxCaloriesPerSlice: vegetarian ? 700 : 1000,
      mustBeVegetarian: vegetarian,
      excludedIngredients: [],
      excludedTools: [],
      maxNumberOfToppings: 6,
      minNumberOfToppings: 2,
    }),
    { headers: { "Content-Type": "application/json", Authorization: `token ${DEMO_TOKEN}` } }
  );
  if (!check(res, { "a pizza came back": (r) => r.status === 200 })) {
    return;
  }
  const body = res.json();
  const diet = { diet: vegetarian ? "vegetarian" : "any" };
  pizzasOrdered.add(1, diet);
  lastToppings.add(body.pizza.ingredients.length - 3); // 3 base ingredients come before the toppings
  vegetarianShare.add(body.vegetarian === true, diet);
  caloriesPerSlice.add(body.calories, diet); // QuickPizza reports the calories of one slice
  recommendTime.add(res.timings.duration);
}
