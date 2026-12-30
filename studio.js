"use strict";

const styles = {
  Cinematic: "Frame this as a widescreen film still. Use directional light, soft atmospheric haze and layers of foreground and background detail. Balance warm highlights against cool shadows, with subtle film grain.",
  Photo: "Make a lifelike editorial photograph. Use a 50mm lens, soft natural side light and a shallow depth of field. Keep fine textures sharp with realistic colors and a softly defocused background.",
  Anime: "Draw a hand-painted anime film frame with delicate line work, clean cel shading and a layered background. Use a luminous sky palette, expressive silhouettes and a subtle sense of motion.",
  "3D": "Create a playful 3D render with tactile surfaces, softly rounded edges and a clear silhouette. Use a pastel studio backdrop, diffused key light, gentle contact shadows and a bright rim light.",
  Fantasy: "Paint an epic fantasy scene. Frame the subject with sweeping shapes, luminous mist and intricate details. Use jewel tones, dramatic shafts of light and a distant horizon to suggest scale."
};

const examples = [
  ["solar", "Solar flare", "Photography", "A fashion portrait of a woman in bright orange wraparound sunglasses and a tangerine windbreaker. Shoot from just below eye level against a saturated orange background. Let hard sunlight catch the curls of her hair and the iridescent lens."],
  ["moon", "Moonlit passage", "Digital art", "A small traveler in a red cloak crosses the glassy surface of a mountain lake. Above a valley of misty teal peaks, a luminous blue moon fills the sky. Frame the scene symmetrically and carry the moonlight into the reflection."],
  ["panda", "Lo-fi panda", "3D", "A cheerful red panda wearing chunky purple headphones and a lavender hoodie, eyes closed as it listens to music. Render soft individual strands of fur and plush fabric in a rounded 3D animation style with a lilac studio backdrop."],
  ["drive", "Coastal drive", "Illustration", "A vintage red sports car rounds a bend on a sunny coastal highway. Compose a dynamic low-angle anime illustration with deep blue water, windswept pines and towering peach clouds. Use crisp ink outlines and bold cel shading."],
  ["knight", "The last watch", "Digital art", "A lone knight wearing silver armor and a windswept scarlet cape surveys a field of poppies. Paint a distant gothic castle above the clouds. Contrast a shaft of golden sunlight with the stormy sky in a detailed fantasy landscape."],
  ["forest", "Emerald essence", "Photography", "A faceted emerald glass perfume bottle on a moss-covered rock in a rainforest. Photograph the bottle up close with a narrow sunbeam illuminating its edges and gold cap. Let the wet foliage dissolve into a soft green background."],
  ["wave", "High tide", "Illustration", "A giant curling wave towers over a tiny sailboat beneath a flat yellow sun. Make a traditional woodblock print in cobalt blue ink on textured ivory paper. Trace the foam in fine sweeping lines."],
  ["ramen", "Ramen island", "3D", "A tiny Japanese ramen shop on a floating island, with warm paper lanterns, stools, stone steps, a small waterfall and a sculpted tree. Use an isometric view and toy-like 3D materials against a mint backdrop."],
  ["tiger", "Winter gaze", "Photography", "A close wildlife portrait of a white tiger looking straight through frosted leaves. Focus on the pale blue eyes. Capture frost on individual whiskers in soft winter backlight with a dark out-of-focus background."],
  ["koi", "Clockwork koi", "Digital art", "An ornate ivory mechanical koi with gold filigree scales and visible brass gears, swimming through swirling crimson silk. Add delicate white blossoms and translucent flowing fins. Render the metal in warm luminous detail."],
  ["glass", "Chromatic drift", "3D", "Balance a tilted stack of translucent blue, lime, pink and violet glass rings in a dark indigo studio. Create a glossy 3D still life with prismatic reflections and pools of refracted light beneath the sculpture."],
  ["palms", "After sundown", "Photography", "A mid-century desert house beside a still swimming pool at twilight. Photograph the glowing interior, silhouetted palms and coral-pink sky reflected in the water. Use a wide architectural composition and a soft film finish."],
  ["orbit", "Golden orbit", "Digital art", "A lone astronaut in a weathered ivory spacesuit looking across an alien canyon. Reflect a blazing sunset and rocky spires in the gold visor. Frame the helmet on the right of a panoramic landscape with amber rim light and glowing dust."]
].map(([id, title, category, text]) => ({id, title, category, text}));

const ideas = [
  "A lighthouse floating above a sea of clouds",
  "A silver train crossing a snowy forest at dusk",
  "A tiny robot tending a rooftop garden",
  "A bookstore at the bottom of the ocean",
  "A city built inside a giant hourglass",
  "A fox exploring a lantern festival in the rain"
];
const $ = selector => document.querySelector(selector);
const editor = $("#editor");
const library = $("#library");
const result = $("#result");
const key = "aipower.saved.v1";
let style = "Cinematic";
let current;
let saved = [];
try {
  const value = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(value)) saved = value.filter(x => typeof x?.text === "string" && typeof x.title === "string");
} catch { /* Storage can be unavailable in private browsing. */ }

function button(label, action) {
  const element = document.createElement("button");
  element.textContent = label;
  element.addEventListener("click", action);
  return element;
}

function choices(container, options, choose) {
  for (const name of options) {
    const option = button(name, () => {
      for (const other of container.querySelectorAll("button")) {
        other.setAttribute("aria-pressed", other === option);
      }
      choose(name);
    });
    option.setAttribute("aria-pressed", name === options[0]);
    container.append(option);
  }
}

function showGallery(category) {
  $("#grid").replaceChildren();
  for (const example of examples) {
    if (example.id === "orbit" || (category !== "All" && example.category !== category)) continue;
    const card = document.createElement("article");
    card.className = "card";
    const art = button("", () => openPrompt(example));
    art.className = "art";
    const picture = new Image();
    picture.src = "media/" + example.id + ".webp";
    picture.alt = "";
    picture.loading = "lazy";
    const caption = document.createElement("span");
    caption.className = "caption";
    const type = document.createElement("small");
    type.textContent = example.category;
    caption.append(example.title, type);
    art.append(picture, caption);
    const bookmark = button("", () => toggle(example));
    bookmark.className = "round";
    bookmark.setAttribute("aria-label", "Save " + example.title);
    bookmark.dataset.id = example.id;
    bookmark.append($(".saved svg").cloneNode(true));
    card.append(art, bookmark);
    $("#grid").append(card);
  }
  refresh();
}

let noticeTimer;
function toggle(entry) {
  const index = saved.findIndex(x => x.text === entry.text);
  if (index < 0) saved.unshift(entry);
  else saved.splice(index, 1);
  let message = index < 0 ? "Prompt saved" : "Removed from saved";
  try {
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {
    message = "Browser storage unavailable. Changes only last until reload.";
  }
  refresh();
  if (editor.open) $("#feedback").textContent = message;
  else if (!library.open) {
    $("#notice").textContent = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $("#notice").textContent = "", 2000);
  }
}

function refresh() {
  $("#count").textContent = saved.length;
  for (const element of document.querySelectorAll(".card .round")) {
    const prompt = examples.find(x => x.id === element.dataset.id);
    element.setAttribute("aria-pressed", saved.some(x => x.text === prompt.text));
  }
  if (editor.open) updateEditor();
  if (library.open) showLibrary();
}

function showLibrary() {
  $("#list").replaceChildren();
  if (!saved.length) {
    const empty = document.createElement("p");
    empty.textContent = "Bookmark a gallery example or save a prompt you create to see it here.";
    $("#list").append(empty);
  }
  for (const entry of saved) {
    const row = document.createElement("div");
    row.className = "entry";
    const view = button(entry.title, () => openPrompt(entry));
    if (examples.some(x => x.id === entry.id)) {
      const thumbnail = new Image();
      thumbnail.src = "media/" + entry.id + ".webp";
      thumbnail.alt = "";
      view.prepend(thumbnail);
    }
    const remove = button("Remove", () => toggle(entry));
    remove.setAttribute("aria-label", "Remove " + entry.title);
    row.append(view, remove);
    $("#list").append(row);
  }
}

function openPrompt(entry) {
  current = entry;
  const preview = $("#preview");
  preview.hidden = !examples.some(x => x.id === entry.id);
  if (!preview.hidden) {
    preview.src = "media/" + entry.id + ".webp";
    preview.alt = entry.title;
  }
  $("#title").textContent = entry.id ? entry.title : "Your image prompt";
  result.value = entry.text;
  $("#feedback").textContent = "";
  updateEditor();
  editor.showModal();
  editor.scrollTop = 0;
}

function updateEditor() {
  const text = result.value.trim();
  const active = saved.some(x => x.text === text);
  $("#save").setAttribute("aria-pressed", active);
  $("#save span").textContent = active ? "Saved" : "Save";
  $("#save").disabled = $("#clipboard").disabled = !text;
  const send = $("#send");
  if (text) send.href = "https://chatgpt.com/?q=" + encodeURIComponent("Create an image of the following scene. " + text);
  else send.removeAttribute("href");
}

result.addEventListener("input", () => {
  $("#feedback").textContent = "";
  updateEditor();
});
$("#save").onclick = () => {
  const text = result.value.trim();
  toggle(text === current.text ? current : {title: text.slice(0, 65) + (text.length > 65 ? "…" : ""), text});
};
$("#clipboard").onclick = async () => {
  try {
    await navigator.clipboard.writeText(result.value.trim());
    $("#feedback").textContent = "Prompt copied";
  } catch {
    result.select();
    $("#feedback").textContent = "Use your device’s Copy command to copy the selected text.";
  }
};

for (const dialog of document.querySelectorAll("dialog")) {
  const close = $("#dismiss").content.firstElementChild.cloneNode(true);
  close.onclick = () => dialog.close();
  dialog.prepend(close);
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}
for (const opener of document.querySelectorAll("[data-open]")) {
  opener.onclick = () => {
    const dialog = document.getElementById(opener.dataset.open);
    if (dialog === library) showLibrary();
    dialog.showModal();
  };
}
const idea = $("#idea");
$("#random").onclick = () => {
  const pool = ideas.filter(value => value !== idea.value);
  idea.value = pool[Math.floor(Math.random() * pool.length)];
  idea.setCustomValidity("");
  idea.focus();
};
idea.oninput = () => idea.setCustomValidity("");
$("#builder").onsubmit = event => {
  event.preventDefault();
  const subject = idea.value.trim();
  if (!subject) {
    idea.setCustomValidity("Describe the image you want to make.");
    idea.reportValidity();
    return;
  }
  const text = subject + (/[.!?]$/.test(subject) ? " " : ". ") + styles[style];
  openPrompt({text, title: subject.slice(0, 65) + (subject.length > 65 ? "…" : "")});
};
$("#behind").onclick = () => openPrompt(examples.find(x => x.id === "orbit"));
choices($("#styles"), Object.keys(styles), value => style = value);
choices($("#filters"), ["All", "Photography", "Digital art", "3D", "Illustration"], showGallery);
showGallery("All");

function highlightSection() {
  const bottom = window.scrollY + window.innerHeight >= document.body.offsetHeight - 3;
  const active = bottom ? "#contact" : $("#explore").getBoundingClientRect().top < 130 ? "#explore" : "#studio";
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", highlightSection, {passive:true});
highlightSection();
