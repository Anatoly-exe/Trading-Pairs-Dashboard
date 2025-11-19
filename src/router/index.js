import { createRouter, createWebHistory } from "vue-router";
import Home from "../views/Home.vue";
import Details from "../views/Details.vue";

const routes = [
  { path: "/", name: "home", component: Home },
  { path: "/details/:id", name: "details", component: Details, props: true },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
