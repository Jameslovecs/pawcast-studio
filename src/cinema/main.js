import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/manrope/latin-700.css";
import "@fontsource/manrope/latin-800.css";
import "./style.css";
import {
  createIcons,
  PawPrint,
  Clapperboard,
  Library,
  FolderOpen,
  Plus,
  Play,
  Pause,
  Download,
  Upload,
  Settings2,
  Cat,
  Dog,
  X,
  Check,
  Copy,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trash2,
  Image,
  Film,
  Sparkles,
  Volume2,
  VolumeX,
  Scissors,
  Link,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  StopCircle,
  FileText,
  Save,
  Search,
  Clock,
  Leaf,
  Menu,
} from "lucide";
import {
  PRESETS,
  MAX_SHOTS,
  FILM_LENGTHS,
  extendStoryboard,
  CASTS,
  CAMERAS,
  newProject,
  newShot,
  uid,
  validateProject,
  selectedShots,
  durationOf,
  readyShots,
  framePrompt,
  motionPrompt,
  makeStoryboard,
  subtitleFile,
  clip,
} from "./model.js";
import {
  projects,
  currentProject,
  saveProject,
  removeProject,
  putAsset,
  assetBlob,
  assetUrl,
  backupProject,
  restoreProject,
  disposeUrls,
  publicPath,
} from "./storage.js";
import {
  generateVideo,
  generateFrame,
  connectFreeAccount,
  connected,
  disconnect,
} from "./providers.js";
import { inspectVideo, extractVideoFrame } from "./render.js";
import { generateShot, generateSequence, generationPlan } from "./sequence.js";
import { AudioPreview } from "../audio.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const icons = {
  PawPrint,
  Clapperboard,
  Library,
  FolderOpen,
  Plus,
  Play,
  Pause,
  Download,
  Upload,
  Settings2,
  Cat,
  Dog,
  X,
  Check,
  Copy,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trash2,
  Image,
  Film,
  Sparkles,
  Volume2,
  VolumeX,
  Scissors,
  Link,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  StopCircle,
  FileText,
  Save,
  Search,
  Clock,
  Leaf,
  Menu,
};
const icon = (name) => `<i data-lucide="${name}" aria-hidden="true"></i>`,
  refresh = () => createIcons({ icons, attrs: { "stroke-width": 1.65 } }),
  time = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`,
  size = (b) => `${(b / 1024 / 1024).toFixed(1)} MB`;
let p = currentProject() || newProject(),
  selected = 0,
  panel = "scene",
  playing = false,
  playSequence = false,
  muted = true,
  previewTicket = 0,
  job = null,
  exporting = false,
  dirtyTimer,
  modalFocus,
  lastExport,
  importKind,
  accountName = "",
  lastError = null;
const audio = new AudioPreview();
$("#app").innerHTML =
  `<div class="app-shell"><aside class="sidebar"><a class="brand" href="./" aria-label="Pawcast home"><span class="brand-icon">${icon("paw-print")}</span><span>pawcast<small>CINEMA STUDIO</small></span></a><button class="button new-film" id="newFilm">${icon("plus")} New film</button><nav aria-label="Studio navigation"><button class="nav active" id="navStudio">${icon("clapperboard")} Studio <span class="nav-dot"></span></button><button class="nav" id="navLibrary">${icon("library")} Scene library</button><button class="nav" id="navProjects">${icon("folder-open")} My projects</button></nav><div class="sidebar-section"><span class="eyebrow">YOUR CAST</span><div id="sidebarCast"></div><button class="text-button" id="editCast">Edit characters</button></div><div class="sidebar-bottom"><div class="engine-pill">${icon("sparkles")} Real AI footage</div><p>Two little characters.<br>A whole world of stories.</p><button class="nav small" id="connection">${icon("settings-2")} Generation settings</button><button class="nav small" id="help">${icon("help-circle")} How it works</button><a class="nav small" href="https://github.com/Jameslovecs/pawcast-studio" target="_blank" rel="noopener">${icon("external-link")} Open source</a></div></aside>
<div class="main-shell"><header class="topbar"><div class="breadcrumb">Workspace <span>/</span> <strong>Director’s room</strong></div><div class="top-actions"><span class="save-status" id="saveStatus">Saved on this device</span><button class="button quiet compact" id="backup" aria-label="Back up project">${icon("save")}<span>Back up</span></button><button class="button primary compact" id="exportTop">${icon("download")} Export film</button></div></header>
<main><section class="project-heading"><div><p class="eyebrow">SMALL CAST. CINEMATIC STORIES.</p><label class="sr-only" for="filmTitle">Film title</label><input id="filmTitle" class="title-input" maxlength="90" value="${esc(p.title)}"><p>Real characters. Rich scenes. Your next little film.</p></div><button class="button quiet" id="storyBrief">${icon("file-text")} Story brief</button></section>
<div class="studio-grid"><section class="screening" aria-label="Film preview"><div class="screening-head"><div class="screen-label"><span class="status-dot"></span><span id="previewLabel">READY TO SCREEN</span></div><label class="ratio-label"><span class="sr-only">Aspect ratio</span><select id="ratio"><option>9:16</option><option>4:5</option><option>1:1</option><option>16:9</option></select></label></div><div class="screen-stage" id="stage"><div class="screen-glow"></div><div class="film-frame" id="filmFrame"><video id="player" playsinline preload="metadata" muted></video><img id="keyframe" alt="First frame of the selected scene"><div class="caption-overlay" id="captionOverlay"></div><span class="frame-badge" id="frameBadge"></span><button class="screen-play" id="screenPlay" aria-label="Play selected shot">${icon("play")}</button></div><div class="screen-side left">PAWCAST ORIGINAL</div><div class="screen-side right">A WORLD IN TWO PAWS</div></div><div class="transport"><button class="icon-button" id="play" aria-label="Play film">${icon("play")}</button><span class="timecode" id="timecode">0:00.0</span><input type="range" id="scrub" min="0" max="3.5" value="0" step="0.01" aria-label="Shot playback position"><span class="timecode total" id="shotDuration"></span><button class="icon-button" id="sound" aria-label="Enable soundtrack" aria-pressed="false">${icon("volume-x")}</button></div><div class="screening-foot"><span id="filmMeta"></span><span class="quality-note">Preview · original AI footage</span></div></section>
<aside class="director" aria-label="Scene director"><div class="panel-tabs" role="tablist" aria-label="Director controls"><button role="tab" data-panel="scene" aria-selected="true">Scene</button><button role="tab" data-panel="cast" aria-selected="false">Cast</button><button role="tab" data-panel="finish" aria-selected="false">Finish</button></div><div id="directorPanel"></div><div class="generation-area"><div id="jobStatus" hidden aria-live="polite"></div><button class="button primary generate-button" id="generate">${icon("sparkles")} Generate video <span>3.5s</span></button><p class="generation-note">Free shared GPU · daily limits apply<br>Keep this tab open while generating.</p></div></aside></div>
<section class="timeline-section"><div class="section-heading"><div><span class="eyebrow">THE SEQUENCE</span><h2>Your story, shot by shot.</h2></div><div class="section-actions"><button class="button light compact" id="extendFilm">${icon("film")} Make it longer</button><button class="button quiet compact" id="importClip">${icon("upload")} Import clip</button><button class="button quiet compact" id="addShot">${icon("plus")} Add shot</button></div></div><div class="sequence-progress"><div><strong id="sequenceReady"></strong><span id="sequencePlan"></span><progress id="filmProgress" max="1" value="0" aria-label="Film generation progress"></progress></div><button class="button primary compact" id="generateRemaining">${icon("sparkles")} Generate remaining shots</button></div><div class="timeline" id="timeline" aria-label="Storyboard"></div><div class="timeline-foot"><span id="timelineMeta"></span><button class="text-button" id="promptPack">${icon("file-text")} Production brief</button></div></section>
<section class="share-card"><div class="share-heading"><span class="x-logo">𝕏</span><div><h2>Make a little noise.</h2><p>Give your film a caption worth stopping for.</p></div></div><label for="postCaption" class="sr-only">X post caption</label><textarea id="postCaption" maxlength="1000" rows="3">${esc(p.postCaption)}</textarea><div class="share-bottom"><span id="captionCount"></span><div><button class="button quiet compact" id="copyPost">${icon("copy")} Copy caption</button><button class="button light compact" id="openX">Open X composer ${icon("external-link")}</button></div></div><p class="micro">Download your film, then attach it in X. Posts are never sent automatically.</p></section><footer><span>Made for little stories with a life of their own.</span><div class="footer-links"><button class="text-button" id="footerSettings">Generation settings</button><button class="text-button" id="privacy">Privacy & credits</button></div></footer></main></div></div>
<dialog id="modal"><header><div id="modalTitle"></div><button class="icon-button" id="closeModal" aria-label="Close dialog">${icon("x")}</button></header><div id="modalBody"></div></dialog><div id="toast" role="status" aria-live="polite"></div><input type="file" id="mediaInput" hidden><input type="file" id="projectInput" accept=".json,.pawcast,application/json" hidden>`;
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("#toast").classList.remove("visible"), 6000);
}
function persist() {
  clearTimeout(dirtyTimer);
  try {
    saveProject(p);
    $("#saveStatus").textContent = "Saved on this device";
  } catch {
    $("#saveStatus").textContent = "Storage full · back up now";
    toast(
      "Your browser could not save this project. Use Back up to keep a copy.",
    );
  }
}
function changed() {
  clearTimeout(dirtyTimer);
  $("#saveStatus").textContent = "Saving…";
  dirtyTimer = setTimeout(persist, 300);
  updateMeta();
}
function shot() {
  return p.shots[selected];
}
function busy() {
  return !!job || exporting;
}
function guard() {
  if (busy()) {
    toast("Finish or stop the current operation first.");
    return true;
  }
  return false;
}
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const basename = () =>
  p.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 65) || "pawcast-film";
async function copy(text, label = "Copied.") {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    modal(
      "Copy this text",
      "Select and copy the text below.",
      `<textarea class="copy-area" readonly>${esc(text)}</textarea>`,
    );
  }
}
function modal(title, description, body, wide = false) {
  modalFocus = document.activeElement;
  $("#modalTitle").innerHTML =
    `<h2>${esc(title)}</h2><p>${esc(description)}</p>`;
  $("#modalBody").innerHTML = body;
  $("#modal").classList.toggle("wide", wide);
  if (!$("#modal").open) $("#modal").showModal();
  refresh();
}
function closeModal() {
  if (exporting) {
    toast("Cancel the export before closing this window.");
    return;
  }
  $("#modal").close();
  modalFocus?.focus();
}
$("#closeModal").onclick = closeModal;
$("#modal").addEventListener("cancel", (ev) => {
  if (exporting) {
    ev.preventDefault();
    toast("Cancel the export first.");
  }
});
function stop() {
  playing = false;
  playSequence = false;
  $("#player").pause();
  audio.stop();
  $("#play").innerHTML = icon("play");
  $("#play").setAttribute("aria-label", "Play film");
  $("#screenPlay").hidden = !shot()?.video;
  refresh();
}
async function selectShot(index) {
  stop();
  selected = clip(index, 0, p.shots.length - 1);
  renderPanel();
  renderTimeline();
  await showShot();
}
async function showShot() {
  const ticket = ++previewTicket,
    s = shot();
  if (!s) return;
  const player = $("#player");
  player.pause();
  $("#filmFrame").style.aspectRatio = p.ratio.replace(":", " / ");
  fitPreview();
  $("#ratio").value = p.ratio;
  $("#previewLabel").textContent = s.video
    ? "READY TO SCREEN"
    : s.needsFrame || (s.continueFrom && !s.preparedFrom)
      ? "SCENE PLANNED · REFERENCE ONLY"
      : "FIRST FRAME · NO VIDEO YET";
  $("#frameBadge").textContent = s.video
    ? "AI-GENERATED FOOTAGE"
    : s.needsFrame || (s.continueFrom && !s.preparedFrom)
      ? "SCENE REFERENCE"
      : "KEYFRAME";
  $("#screenPlay").hidden = !s.video;
  $("#keyframe").hidden = !!s.video;
  player.hidden = !s.video;
  $("#captionOverlay").textContent = p.captions ? s.caption : "";
  $("#captionOverlay").className =
    `caption-overlay ${p.captionPosition} ${p.captionStyle}`;
  $("#scrub").min = s.in;
  $("#scrub").max = s.out;
  $("#scrub").value = s.in;
  $("#scrub").disabled = !s.video;
  $("#shotDuration").textContent = time(s.out - s.in);
  $("#timecode").textContent = "0:00.0";
  try {
    const image = await assetUrl(s.image);
    if (ticket !== previewTicket) return;
    $("#keyframe").src = image;
    player.poster = image;
    if (s.video) {
      const url = await assetUrl(s.video);
      if (ticket !== previewTicket) return;
      player.src = url;
      player.onloadedmetadata = () => {
        if (ticket === previewTicket) {
          player.currentTime = s.in;
        }
      };
    } else {
      player.removeAttribute("src");
      player.load();
    }
  } catch (err) {
    toast(err.message);
  }
  updateMeta();
}
async function playFilm(sequence = true) {
  if (guard()) return;
  if (playing) {
    stop();
    return;
  }
  const s = shot();
  if (!s.video) {
    toast("Generate this shot or import a video to preview motion.");
    return;
  }
  playing = true;
  playSequence = sequence;
  $("#screenPlay").hidden = true;
  $("#play").innerHTML = icon("pause");
  $("#play").setAttribute("aria-label", "Pause film");
  refresh();
  const player = $("#player");
  if (player.currentTime >= s.out - 0.05 || player.currentTime < s.in)
    player.currentTime = s.in;
  try {
    await player.play();
    if (!muted)
      audio
        .play({ ...p, duration: Math.max(durationOf(p), 1) }, 0)
        .catch(() => {});
  } catch {
    stop();
    toast("Playback could not start. Select the shot and try again.");
  }
}
$("#player").addEventListener("timeupdate", async () => {
  const s = shot(),
    v = $("#player");
  $("#scrub").value = v.currentTime;
  $("#timecode").textContent = time(Math.max(0, v.currentTime - s.in));
  if (playing && v.currentTime >= s.out - 0.045) {
    const sequence = playSequence;
    const next = p.shots.findIndex((x, i) => i > selected && x.enabled);
    if (sequence && next >= 0 && p.shots[next].video) {
      stop();
      selected = next;
      renderTimeline();
      renderPanel();
      await showShot();
      const ticket = previewTicket;
      const go = () => {
        if (ticket === previewTicket) playFilm(true);
      };
      if (v.readyState >= 2) go();
      else v.addEventListener("loadeddata", go, { once: true });
    } else stop();
  }
});
$("#player").addEventListener("ended", () => {
  if (playing && selected === p.shots.length - 1) stop();
});
function updateMeta() {
  const ready = readyShots(p).length,
    total = selectedShots(p).length;
  $("#filmMeta").textContent =
    `${total} shot${total === 1 ? "" : "s"} · ${durationOf(p).toFixed(1)}s ${ready < total ? "planned" : "film"} · ${p.ratio}`;
  $("#timelineMeta").textContent =
    `${ready} of ${total} included shots have footage${ready < total ? " · unfinished shots must be generated or excluded before export" : ""}`;
  $("#captionCount").textContent = `${p.postCaption.length} / 280 characters`;
  $("#captionCount").classList.toggle("warning", p.postCaption.length > 280);
  $("#generate span").textContent =
    `${Number((shot()?.duration || 3.5).toFixed(2))}s`;
  $("#generate").disabled = busy();
  const readyDuration = readyShots(p).reduce((sum, s) => sum + s.out - s.in, 0);
  $("#sequenceReady").textContent =
    `${readyDuration.toFixed(1)}s of footage ready`;
  $("#sequencePlan").textContent =
    ready < total
      ? `${durationOf(p).toFixed(1)}s planned · ${total - ready} shots to generate`
      : "Every included shot is ready to export";
  $("#filmProgress").value = total ? ready / total : 0;
  $("#generateRemaining").disabled = busy() || ready === total;
  $("#generateRemaining").innerHTML =
    `${icon("sparkles")} ${ready === total ? "All shots ready" : `Generate ${total - ready} remaining shot${total - ready === 1 ? "" : "s"}`}`;
  for (const control of $$(
    "#directorPanel input, #directorPanel textarea, #directorPanel select, #directorPanel button, #filmTitle, #postCaption, #ratio",
  ))
    control.disabled = busy();
  refresh();
}
async function renderCast() {
  const cast = p.cast;
  $("#sidebarCast").innerHTML =
    `<div class="cast-preview"><img alt="Your two recurring characters" src="${esc(await assetUrl(cast.reference))}"><div><strong>${esc(cast.name)}</strong><span>Two ${p.species} · one story</span></div></div>`;
}
function renderPanel() {
  const s = shot();
  $$("[data-panel]").forEach((b) => {
    b.setAttribute(
      "aria-selected",
      b.dataset.panel === panel ? "true" : "false",
    );
  });
  if (panel === "scene") {
    $("#directorPanel").innerHTML =
      `<div class="panel-heading"><span class="eyebrow">SHOT ${String(selected + 1).padStart(2, "0")}</span><span class="status-tag ${s.video ? "ready" : ""}">${s.video ? "Take ready" : "Needs footage"}</span></div><label class="field-label" for="shotTitle">Scene name</label><input id="shotTitle" maxlength="60" value="${esc(s.title)}"><label class="field-label" for="setting">Where are we?</label><textarea id="setting" rows="2" maxlength="1200">${esc(s.setting)}</textarea><div class="field-row"><label class="field-label" for="action">What happens?</label><span class="subtle">Be specific about each pet</span></div><textarea id="action" class="action-input" rows="4" maxlength="2000">${esc(s.action)}</textarea><div class="two-fields"><div><label class="field-label" for="camera">Camera</label><select id="camera">${Object.entries(
        CAMERAS,
      )
        .map(
          ([k, v]) =>
            `<option value="${k}" ${s.camera === k ? "selected" : ""}>${v}</option>`,
        )
        .join(
          "",
        )}</select></div><div><label class="field-label" for="duration">Generate</label><select id="duration">${[
        ...new Set([2, 3.5, 5, s.duration]),
      ]
        .sort((a, b) => a - b)
        .map(
          (d) =>
            `<option value="${d}" ${s.duration === d ? "selected" : ""}>${Number(d.toFixed(2))} seconds</option>`,
        )
        .join(
          "",
        )}</select></div></div><div class="frame-tools"><button class="button quiet compact" id="reimagine">${icon("image")} Reimagine frame</button><button class="icon-button" id="uploadFrame" aria-label="Import a first-frame image">${icon("upload")}</button></div><p class="micro">${s.continueFrom ? "Continues from the linked clip’s last frame. Generate video carries the scene forward; Reimagine starts a new scene." : s.needsFrame ? "Scene planned. Generate video will create its first frame, then animate it." : "Reimagine changes the location using your cast reference. Generate video animates the current frame."}</p>${s.takes.length ? `<button class="text-button take-link" id="takes">${icon("film")} ${s.takes.length} previous take${s.takes.length === 1 ? "" : "s"}</button>` : ""}`;
    bind("shotTitle", "title");
    bind("setting", "setting");
    bind("action", "action");
    $("#camera").onchange = (e) => {
      s.camera = e.target.value;
      changed();
    };
    $("#duration").onchange = (e) => {
      s.duration = Number(e.target.value);
      if (!s.video) {
        s.sourceDuration = s.duration;
        s.in = 0;
        s.out = s.duration;
      }
      changed();
      renderTimeline();
    };
    $("#reimagine").onclick = () => runGeneration("frame");
    $("#uploadFrame").onclick = () => chooseFile("frame");
    if ($("#takes")) $("#takes").onclick = openTakes;
  } else if (panel === "cast") {
    $("#directorPanel").innerHTML =
      `<div class="panel-heading"><span class="eyebrow">THE RECURRING DUO</span><span class="status-tag">Reference locked</span></div><div class="cast-choice"><button class="${p.species === "cats" ? "selected" : ""}" id="chooseCats">${icon("cat")} Two cats</button><button class="${p.species === "dogs" ? "selected" : ""}" id="chooseDogs">${icon("dog")} Two dogs</button></div><div class="character-reference" id="castRefPreview"></div><div class="two-fields"><div><label class="field-label" for="firstName">First character</label><input id="firstName" maxlength="24" value="${esc(p.cast.first)}"></div><div><label class="field-label" for="secondName">Second character</label><input id="secondName" maxlength="24" value="${esc(p.cast.second)}"></div></div><label class="field-label" for="castDescription">Identity & wardrobe</label><textarea id="castDescription" rows="3" maxlength="1000">${esc(p.cast.description)}</textarea><button class="button quiet full" id="uploadCast">${icon("upload")} Use my own duo reference</button><p class="micro">Use one clear image containing both pets. Every new frame references this master image to reduce character drift.</p>`;
    assetUrl(p.cast.reference).then((url) => {
      if ($("#castRefPreview"))
        $("#castRefPreview").innerHTML =
          `<img src="${esc(url)}" alt="Master character reference">`;
    });
    $("#chooseCats").onclick = () => switchCast("cats");
    $("#chooseDogs").onclick = () => switchCast("dogs");
    for (const [id, key] of [
      ["firstName", "first"],
      ["secondName", "second"],
      ["castDescription", "description"],
    ])
      $("#" + id).oninput = (e) => {
        p.cast[key] = e.target.value;
        p.cast.name = `${p.cast.first} & ${p.cast.second}`;
        changed();
        renderCast();
      };
    $("#uploadCast").onclick = () => chooseFile("cast");
  } else {
    $("#directorPanel").innerHTML =
      `<div class="panel-heading"><span class="eyebrow">THE FINISHING TOUCHES</span></div><label class="toggle-row"><span>On-screen captions</span><input type="checkbox" id="captions" ${p.captions ? "checked" : ""}></label><label class="field-label" for="shotCaption">Caption for this shot</label><textarea id="shotCaption" maxlength="160" rows="3">${esc(s.caption)}</textarea><div class="two-fields"><div><label class="field-label" for="captionPosition">Position</label><select id="captionPosition"><option value="bottom" ${p.captionPosition === "bottom" ? "selected" : ""}>Lower third</option><option value="top" ${p.captionPosition === "top" ? "selected" : ""}>Upper third</option></select></div><div><label class="field-label" for="captionStyle">Style</label><select id="captionStyle"><option value="clean" ${p.captionStyle === "clean" ? "selected" : ""}>Clean cinema</option><option value="boxed" ${p.captionStyle === "boxed" ? "selected" : ""}>Soft box</option></select></div></div><label class="field-label" for="music">Soundtrack</label><select id="music"><option value="cozy">After hours · mellow keys</option><option value="mischief">Small mischief · playful keys</option><option value="none">No soundtrack</option></select><p class="micro">Original synthesized music. Generated clips are silent; imported clip audio is replaced by this soundtrack.</p><div class="trim-heading">${icon("scissors")} Trim this shot</div><div class="two-fields"><div><label class="field-label" for="trimIn">In · seconds</label><input type="number" id="trimIn" min="0" max="${s.sourceDuration - 0.1}" step="0.1" value="${s.in.toFixed(2)}"></div><div><label class="field-label" for="trimOut">Out · seconds</label><input type="number" id="trimOut" min="0.1" max="${s.sourceDuration}" step="0.1" value="${s.out.toFixed(2)}"></div></div><label class="toggle-row"><span>Include in final film</span><input type="checkbox" id="included" ${s.enabled ? "checked" : ""}></label>`;
    $("#music").value = p.music;
    $("#captions").onchange = (e) => {
      p.captions = e.target.checked;
      changed();
      showCaption();
    };
    $("#shotCaption").oninput = (e) => {
      s.caption = e.target.value;
      changed();
      showCaption();
    };
    for (const key of ["captionPosition", "captionStyle", "music"])
      $("#" + key).onchange = (e) => {
        p[key] = e.target.value;
        changed();
        showCaption();
        if (key === "music") stop();
      };
    $("#trimIn").oninput = (e) => {
      s.in = clip(Number(e.target.value) || 0, 0, s.out - 0.1);
      changed();
      showShot();
      renderTimeline();
    };
    $("#trimOut").oninput = (e) => {
      s.out = clip(
        Number(e.target.value) || s.sourceDuration,
        s.in + 0.1,
        s.sourceDuration,
      );
      changed();
      showShot();
      renderTimeline();
    };
    $("#included").onchange = (e) => {
      s.enabled = e.target.checked;
      changed();
      renderTimeline();
    };
  }
  refresh();
  updateMeta();
}
function fitPreview() {
  const stage = $("#stage"),
    frame = $("#filmFrame");
  const [a, b] = p.ratio.split(":").map(Number);
  const w = Math.min(
    stage.clientWidth - 40,
    ((stage.clientHeight - 30) * a) / b,
  );
  frame.style.width = w + "px";
  frame.style.height = (w * b) / a + "px";
  $("#captionOverlay").style.fontSize =
    Math.min(w * 0.052, ((w * b) / a) * 0.046) + "px";
}
new ResizeObserver(fitPreview).observe($("#stage"));
function showCaption() {
  $("#captionOverlay").textContent = p.captions ? shot().caption : "";
  $("#captionOverlay").className =
    `caption-overlay ${p.captionPosition} ${p.captionStyle}`;
}
function bind(id, key) {
  $("#" + id).oninput = (e) => {
    shot()[key] = e.target.value;
    changed();
    if (key === "title") renderTimeline();
  };
}
async function renderTimeline() {
  const current = p;
  const cards = await Promise.all(
    p.shots.map(
      async (s, i) =>
        `<article class="shot-card ${i === selected ? "selected" : ""} ${!s.enabled ? "excluded" : ""}"><button class="shot-select" data-select="${i}" aria-label="Select shot ${i + 1}: ${esc(s.title)}" aria-pressed="${i === selected}"><div class="shot-thumbnail"><img src="${esc(await assetUrl(s.image))}" alt="${esc(s.title)}" loading="lazy"><span class="shot-index">${String(i + 1).padStart(2, "0")}</span><span class="shot-length">${(s.out - s.in).toFixed(1)}s</span><span class="shot-state ${s.video ? "ready" : ""}">${s.video ? icon("play") : s.needsFrame || (s.continueFrom && !s.preparedFrom) ? "PLAN" : "FRAME"}</span></div><div class="shot-copy"><strong>${esc(s.title)}</strong><span>${!s.enabled ? "Excluded" : s.video ? "Footage ready" : s.continueFrom ? "Continue previous clip" : s.needsFrame ? "Scene planned" : "Generate motion"}</span></div></button><div class="shot-actions"><button class="icon-button" data-move="${i}:-1" aria-label="Move shot ${i + 1} earlier" ${i === 0 ? "disabled" : ""}>${icon("chevron-left")}</button><button class="icon-button" data-duplicate="${i}" aria-label="Duplicate shot ${i + 1}">${icon("copy")}</button><button class="icon-button" data-remove="${i}" aria-label="Remove shot ${i + 1}" ${p.shots.length === 1 ? "disabled" : ""}>${icon("trash-2")}</button><button class="icon-button" data-move="${i}:1" aria-label="Move shot ${i + 1} later" ${i === p.shots.length - 1 ? "disabled" : ""}>${icon("chevron-right")}</button></div></article>`,
    ),
  );
  if (p !== current) return;
  $("#timeline").innerHTML =
    cards.join("") +
    `<button class="add-shot-card" id="addShotCard">${icon("plus")}<span>Another little moment</span></button>`;
  $$("[data-select]").forEach(
    (b) =>
      (b.onclick = () => {
        if (!guard()) selectShot(Number(b.dataset.select));
      }),
  );
  $$("[data-move]").forEach(
    (b) =>
      (b.onclick = () => {
        if (guard()) return;
        const [i, d] = b.dataset.move.split(":").map(Number),
          next = i + d;
        const chosen = shot().id;
        [p.shots[i], p.shots[next]] = [p.shots[next], p.shots[i]];
        selected = p.shots.findIndex((s) => s.id === chosen);
        changed();
        renderTimeline();
      }),
  );
  $$("[data-duplicate]").forEach(
    (b) =>
      (b.onclick = () => {
        if (guard() || !canAdd()) return;
        const i = Number(b.dataset.duplicate),
          s = structuredClone(p.shots[i]);
        s.id = uid();
        s.title += " (copy)";
        p.shots.splice(i + 1, 0, s);
        changed();
        selectShot(i + 1);
      }),
  );
  $$("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        if (guard()) return;
        const i = Number(b.dataset.remove),
          removed = p.shots.splice(i, 1)[0];
        selected = Math.min(selected, p.shots.length - 1);
        changed();
        selectShot(selected);
        toast(
          `“${removed.title}” removed. Its media remains in your project backup if saved earlier.`,
        );
      }),
  );
  $("#addShotCard").onclick = openLibrary;
  refresh();
  updateMeta();
}
function canAdd() {
  if (p.shots.length >= MAX_SHOTS) {
    toast(
      `This film already has ${MAX_SHOTS} shots. Remove an unused shot to add another.`,
    );
    return false;
  }
  return true;
}
function switchCast(species) {
  if (species === p.species) return;
  if (guard()) return;
  persist();
  p = newProject(species);
  selected = 0;
  persist();
  syncProject();
  toast("Started a film with the new duo. Your previous project is saved.");
}
function syncProject() {
  stop();
  $("#filmTitle").value = p.title;
  $("#postCaption").value = p.postCaption;
  selected = Math.min(selected, p.shots.length - 1);
  renderCast();
  renderPanel();
  renderTimeline();
  showShot();
  updateMeta();
}
function openLibrary() {
  if (guard()) return;
  modal(
    "A world for your little cast.",
    "Choose an original scene. Ready footage can be edited and exported immediately.",
    `<div class="library-grid">${PRESETS.filter((x) => x.species === p.species)
      .map(
        (x) =>
          `<button class="library-card" data-preset="${x.id}"><img src="${publicPath(x.image)}" alt="${esc(x.title)}"><div><span class="eyebrow">${x.video ? "AI FOOTAGE INCLUDED" : "CHARACTER-CONSISTENT FRAME"}</span><h3>${esc(x.title)}</h3><p>${esc(x.place)}</p></div><span class="library-action">${icon("plus")} Add to film</span></button>`,
      )
      .join(
        "",
      )}</div><div class="dialog-footer"><p>Want a different world? Add any frame, change the location, then choose Reimagine frame.</p><button class="button quiet" id="blankShot">${icon("plus")} Blank scene</button></div>`,
    true,
  );
  $$("[data-preset]").forEach(
    (b) =>
      (b.onclick = () => {
        if (!canAdd()) return;
        p.shots.push(newShot(PRESETS.find((x) => x.id === b.dataset.preset)));
        changed();
        closeModal();
        selectShot(p.shots.length - 1);
      }),
  );
  $("#blankShot").onclick = () => {
    if (!canAdd()) return;
    const s = newShot(
      PRESETS.find((x) => x.species === p.species),
      false,
    );
    s.title = "A new moment";
    s.image = p.cast.reference;
    s.setting = "";
    s.action = "";
    p.shots.push(s);
    changed();
    closeModal();
    selectShot(p.shots.length - 1);
  };
}
function openNew() {
  if (guard()) return;
  modal(
    "Every duo has a story.",
    "Start a new film. Your current project will be saved.",
    `<div class="new-options">${["cats", "dogs"]
      .map((species) => {
        const ref = CASTS[species];
        return `<button data-new="${species}"><img src="${publicPath(ref.reference)}" alt="${ref.name}"><div><h3>${ref.name}</h3><p>Two ${species}. One ready-to-edit scene.</p></div></button>`;
      })
      .join(
        "",
      )}</div><button class="button quiet full" id="restoreProject">${icon("upload")} Restore a project backup</button>`,
  );
  $$("[data-new]").forEach(
    (b) =>
      (b.onclick = () => {
        persist();
        p = newProject(b.dataset.new);
        selected = 0;
        persist();
        closeModal();
        syncProject();
      }),
  );
  $("#restoreProject").onclick = () => $("#projectInput").click();
}
function openProjects() {
  if (guard()) return;
  persist();
  const all = projects();
  modal(
    "Your little film collection.",
    "Projects and generated media are stored in this browser. Back up films you want to keep.",
    `<div class="project-list">${all.map((x) => `<div class="project-row"><button data-project="${x.id}"><span>${icon(x.species === "cats" ? "cat" : "dog")}</span><div><strong>${esc(x.title)}</strong><small>${x.shots.length} shots · ${new Date(x.updatedAt).toLocaleDateString("en-US")}</small></div></button><button class="icon-button" data-delete-project="${x.id}" aria-label="Remove ${esc(x.title)}">${icon("trash-2")}</button></div>`).join("")}</div><button class="button quiet full" id="restoreProject">${icon("upload")} Restore a backup</button>`,
  );
  $$("[data-project]").forEach(
    (b) =>
      (b.onclick = () => {
        p = all.find((x) => x.id === b.dataset.project);
        selected = 0;
        persist();
        closeModal();
        syncProject();
      }),
  );
  $$("[data-delete-project]").forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.deleteProject;
        if (id === p.id) {
          toast("Open a different project before removing the current one.");
          return;
        }
        removeProject(id);
        b.closest(".project-row").remove();
        toast(
          "Project removed from the list. Downloaded backups are unaffected.",
        );
      }),
  );
  $("#restoreProject").onclick = () => $("#projectInput").click();
}
function openExtend() {
  if (guard()) return;
  const current = durationOf(p);
  const choices = [...FILM_LENGTHS, 120].filter((d) => d - current >= 2);
  if (!choices.length) {
    toast(
      "This film is already near the two-minute export limit. Trim it or start a new film.",
    );
    return;
  }
  const defaultLength = choices.find((d) => d >= 30) || choices[0];
  modal(
    "Give the story more time.",
    "Add new shots after the existing sequence. Your completed clips stay in place.",
    `<div class="length-summary"><span>Current sequence</span><strong>${current.toFixed(1)} seconds</strong></div><label class="field-label" for="extendLength">Aim for</label><select id="extendLength">${choices.map((d) => `<option value="${d}" ${d === defaultLength ? "selected" : ""}>${d} seconds${d === 120 ? " · maximum" : ""}</option>`).join("")}</select><label class="field-label" for="extendMode">How should the story continue?</label><select id="extendMode"><option value="continuation">Continue the scene · use each clip’s final frame</option><option value="scenes">New scenes · use the master duo reference</option></select><div class="brief-note"><strong id="extendCount"></strong><p id="extendExplanation"></p></div><button class="button primary full" id="planExtension">${icon("film")} Add the next chapters</button><p class="micro">This creates an editable plan. New AI footage is generated when you start the shot queue. Free daily limits apply; character continuity can vary.</p>`,
  );
  const update = () => {
    const count = Math.ceil((Number($("#extendLength").value) - current) / 5);
    $("#extendCount").textContent = `${count} new shots · up to 5 seconds each`;
    $("#extendExplanation").textContent =
      $("#extendMode").value === "continuation"
        ? "Each new clip begins with the last frame of its linked previous clip. Review the actions before generating; keep the same location for the smoothest joins."
        : "Each scene gets a new first frame made from your original character reference, followed by a video. Review the locations and actions before generating.";
  };
  $("#extendLength").onchange = update;
  $("#extendMode").onchange = update;
  update();
  $("#planExtension").onclick = () => {
    try {
      const target = Number($("#extendLength").value);
      const added = extendStoryboard(p, target, $("#extendMode").value);
      const firstIndex = p.shots.length;
      p.shots.push(...added);
      p.targetDuration = target;
      persist();
      closeModal();
      selectShot(firstIndex);
      toast(
        `${added.length} new shots planned. Review them, then choose Generate remaining shots.`,
      );
    } catch (err) {
      toast(err.message);
    }
  };
}
function openSequence() {
  if (guard()) return;
  const plan = generationPlan(p);
  if (!plan.videos) {
    toast("Every included shot already has footage.");
    return;
  }
  modal(
    "Bring the rest of the story to life.",
    "One shot at a time. Every completed frame and clip is saved on this device.",
    `<div class="queue-summary"><div><strong>${plan.videos}</strong><span>new video clips</span></div><div><strong>${plan.frames}</strong><span>new scene frames</span></div><div><strong>${durationOf(p).toFixed(1)}s</strong><span>planned film</span></div></div><ol class="queue-list">${plan.shots.map((s) => `<li><strong>${esc(s.title)}</strong><span>${Number(s.duration.toFixed(2))}s · ${s.continueFrom ? "continue linked clip" : s.needsFrame ? "create frame + video" : "animate ready frame"}</span></li>`).join("")}</ol><div class="brief-note"><strong>Free GPU capacity can run out before the film is complete.</strong><p>The queue stops at the first error. Come back after your allowance resets, then start the remaining shots. Keep this tab open; interrupted provider jobs cannot be resumed, but saved clips are skipped automatically.</p></div><p class="micro">References and prompts are sent to the public Hugging Face Spaces shown in Generation settings. No paid service is used.</p><button class="button primary full" id="startSequence">${icon("sparkles")} Generate remaining shots</button>`,
  );
  $("#startSequence").onclick = () => {
    closeModal();
    runGeneration("sequence");
  };
}
function openBrief() {
  if (guard()) return;
  modal(
    "Start with a story.",
    "Build a 15, 30 or 60-second story, then generate the scenes in order.",
    `<label class="field-label" for="topic">What is your film about?</label><textarea id="topic" rows="3" maxlength="500" placeholder="Two cats launch an AI startup… and discover the real product is noodles.">${esc(p.topic)}</textarea><div class="topic-chips"><button data-topic="Two cats launch an AI startup, but the real product is noodles.">AI startup life</button><button data-topic="A slow morning growing something real while the internet moves too fast.">Slow living</button><button data-topic="Our co-founders discover the most important deadline is breakfast.">Deadline energy</button></div><label class="field-label" for="filmLength">Planned film length</label><select id="filmLength">${FILM_LENGTHS.map((d) => `<option value="${d}" ${d === (p.targetDuration || 30) ? "selected" : ""}>${d} seconds · ${d / 5} scenes</option>`).join("")}</select><div class="brief-note"><strong>A beginning, a little trouble, a shared payoff.</strong><p>This editable outline is created locally. Generate remaining shots creates each scene from the master duo image, then its video. Free GPU limits may require more than one day; completed frames and clips are saved. Your current film stays in My projects.</p></div><button class="button primary full" id="createBoard">${icon("clapperboard")} Create a new storyboard</button><button class="button quiet full" id="findIdeas">${icon("search")} Browse current tech headlines</button>`,
  );
  $$("[data-topic]").forEach(
    (b) => (b.onclick = () => ($("#topic").value = b.dataset.topic)),
  );
  $("#createBoard").onclick = () => {
    const topic = $("#topic").value.trim();
    if (!topic) {
      toast("Add a topic first.");
      return;
    }
    persist();
    const original = p;
    p = validateProject(structuredClone(original));
    p.id = uid();
    p.topic = topic;
    p.title = topic.split(/[.!?]/)[0].slice(0, 65) || "A new little story";
    p.targetDuration = Number($("#filmLength").value);
    p.shots = makeStoryboard(p, p.targetDuration);
    p.postCaption = `${topic}\nAI-generated with Pawcast. #AIVideo`;
    selected = 0;
    persist();
    closeModal();
    syncProject();
    toast(
      `Your ${p.targetDuration}-second plan is ready. Review the scenes, then generate remaining shots.`,
    );
  };
  $("#findIdeas").onclick = showTrends;
}
async function showTrends() {
  modal(
    "A spark for your next film.",
    "Current tech headlines from Hacker News. These are source ideas, not X trends.",
    `<p id="trendState">Loading recent headlines…</p><div id="trendList"></div>`,
  );
  try {
    const since = Math.floor(Date.now() / 1000) - 86400 * 2,
      r = await fetch(
        `https://hn.algolia.com/api/v1/search?tags=story&numericFilters=created_at_i>${since},points>20&hitsPerPage=8`,
        { signal: AbortSignal.timeout(12000) },
      );
    if (!r.ok) throw new Error();
    const data = await r.json();
    if (!$("#trendList")) return;
    $("#trendState").textContent = data.hits.length
      ? "Choose a headline to use as your story topic."
      : "No matching headlines right now. Paste a topic in your story brief.";
    $("#trendList").innerHTML = data.hits
      .map(
        (h, i) =>
          `<div class="trend-row"><button data-trend="${i}">${esc(h.title)}</button><a href="https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}" target="_blank" rel="noopener">Source ${icon("external-link")}</a></div>`,
      )
      .join("");
    $$("[data-trend]").forEach(
      (b) =>
        (b.onclick = () => {
          p.topic = data.hits[Number(b.dataset.trend)].title;
          changed();
          openBrief();
        }),
    );
    refresh();
  } catch {
    if ($("#trendState"))
      $("#trendState").textContent =
        "The headline feed is unavailable. You can still paste any topic into Story brief.";
  }
}
function chooseFile(kind) {
  if (guard()) return;
  importKind = kind;
  $("#mediaInput").accept =
    kind === "clip"
      ? "video/mp4,video/webm,video/quicktime"
      : "image/png,image/jpeg,image/webp";
  $("#mediaInput").click();
}
$("#mediaInput").onchange = async (ev) => {
  const file = ev.target.files?.[0];
  ev.target.value = "";
  if (!file) return;
  if (guard()) return;
  stop();
  try {
    if (importKind === "clip") {
      if (file.size > 40 * 1024 * 1024)
        throw new Error("Choose a video smaller than 40 MB.");
      const meta = await inspectVideo(file),
        ref = await putAsset(file);
      keepTake();
      Object.assign(shot(), {
        video: ref,
        sourceDuration: meta.duration,
        in: 0,
        out: meta.duration,
      });
      toast(
        "Clip imported. Original audio is replaced by the selected soundtrack.",
      );
    } else {
      if (
        !/^image\/(png|jpeg|webp)$/.test(file.type) ||
        file.size > 12 * 1024 * 1024
      )
        throw new Error("Choose a PNG, JPEG or WebP under 12 MB.");
      const bitmap = await createImageBitmap(file);
      if (bitmap.width > 8192 || bitmap.height > 8192) {
        bitmap.close();
        throw new Error("Choose an image with both sides under 8192 pixels.");
      }
      bitmap.close();
      const ref = await putAsset(file);
      if (importKind === "cast") {
        p.cast.reference = ref;
        toast(
          "Master reference updated. Reimagine each scene to use these characters.",
        );
      } else {
        keepTake();
        shot().image = ref;
        shot().video = null;
        shot().continueFrom = null;
        shot().preparedFrom = null;
        shot().needsFrame = false;
        toast("First frame imported. Generate video to animate it.");
      }
    }
    persist();
    syncProject();
  } catch (err) {
    toast(err.message);
  }
};
$("#projectInput").onchange = async (ev) => {
  const file = ev.target.files?.[0];
  ev.target.value = "";
  if (!file) return;
  try {
    persist();
    p = await restoreProject(file);
    selected = 0;
    closeModal();
    syncProject();
    toast("Project and media restored.");
  } catch (err) {
    toast(`Could not restore: ${err.message}`);
  }
};
function keepTake() {
  const s = shot();
  if (s.video) {
    s.takes.push({
      video: s.video,
      image: s.image,
      duration: s.sourceDuration,
      date: Date.now(),
      provider: s.provenance?.provider || "Imported / sample",
    });
    s.takes = s.takes.slice(-5);
  }
}
async function openTakes() {
  const s = shot();
  modal(
    "A different take.",
    "Restore an earlier clip, or download the source footage.",
    `<div class="take-list">${s.takes.map((t, i) => `<div class="take-row"><div><strong>Take ${i + 1}</strong><p>${esc(t.provider)} · ${t.duration.toFixed(1)}s</p></div><button class="button quiet compact" data-take="${i}">Restore</button></div>`).join("")}</div>${s.video ? '<button class="button quiet full" id="downloadSource">Download current source clip</button>' : ""}`,
  );
  $$("[data-take]").forEach(
    (b) =>
      (b.onclick = () => {
        const t = s.takes.splice(Number(b.dataset.take), 1)[0];
        keepTake();
        s.video = t.video;
        if (t.image) s.image = t.image;
        s.sourceDuration = t.duration;
        s.in = 0;
        s.out = t.duration;
        persist();
        closeModal();
        syncProject();
      }),
  );
  if ($("#downloadSource"))
    $("#downloadSource").onclick = async () =>
      download(await assetBlob(s.video), `${basename()}-source.mp4`);
}
async function storeGenerated(blob) {
  try {
    return await putAsset(blob);
  } catch {
    download(
      blob,
      `${basename()}-recovered.${blob.type.startsWith("video/") ? "mp4" : "png"}`,
    );
    throw new Error(
      "Browser storage is full. The generated result was downloaded so you can keep it. Back up your project before freeing space.",
    );
  }
}
function generationIO() {
  return {
    assetBlob,
    putAsset: storeGenerated,
    generateFrame,
    generateVideo,
    inspectVideo,
    extractFrame: extractVideoFrame,
    save: async () => {
      clearTimeout(dirtyTimer);
      saveProject(p);
      $("#saveStatus").textContent = "Saved on this device";
      renderTimeline();
      updateMeta();
    },
  };
}
async function runGeneration(kind) {
  if (guard()) return;
  const s = shot();
  if (kind !== "sequence" && (!s.action.trim() || !s.setting.trim())) {
    toast("Describe the setting and what each animal does first.");
    return;
  }
  stop();
  lastError = null;
  job = { controller: new AbortController(), kind, started: Date.now() };
  const currentJob = job;
  const label =
    kind === "sequence"
      ? "Generating your sequence"
      : kind === "video"
        ? "Generating motion"
        : "Reimagining the scene";
  $("#jobStatus").hidden = false;
  $("#jobStatus").innerHTML =
    `<div class="job-title"><span class="spinner"></span><strong>${label}</strong><span id="elapsed">0s</span></div><p id="jobMessage">Preparing your reference…</p><progress id="queueProgress" max="1" value="0" aria-label="Shot queue progress" ${kind === "sequence" ? "" : "hidden"}></progress><button class="text-button" id="stopWaiting">${icon("stop-circle")} Stop waiting</button>`;
  $("#stopWaiting").onclick = () => {
    currentJob.controller.abort();
    $("#stopWaiting").disabled = true;
  };
  const ticker = setInterval(() => {
    if ($("#elapsed"))
      $("#elapsed").textContent =
        `${Math.floor((Date.now() - currentJob.started) / 1000)}s`;
  }, 1000);
  updateMeta();
  refresh();
  const onStatus = (message) => {
    if ($("#jobMessage")) $("#jobMessage").textContent = message;
  };
  const options = { signal: currentJob.controller.signal, onStatus };
  try {
    if (kind === "sequence") {
      await generateSequence(p, generationIO(), {
        signal: options.signal,
        onProgress: ({ shot: current, completed, total, message }) => {
          const index = p.shots.findIndex((s) => s.id === current.id);
          if (selected !== index) {
            selected = index;
            renderPanel();
            showShot();
          }
          onStatus(
            `${completed} of ${total} saved · ${current.title}: ${message}`,
          );
          $("#queueProgress").value = completed / total;
        },
      });
    } else if (kind === "video") {
      await generateShot(p, s, generationIO(), { ...options, overwrite: true });
    } else {
      const result = await generateFrame(
        await assetBlob(p.cast.reference),
        framePrompt(p, s),
        options,
      );
      const ref = await storeGenerated(result.blob);
      keepTake();
      Object.assign(s, {
        image: ref,
        video: null,
        needsFrame: false,
        continueFrom: null,
        preparedFrom: null,
      });
      saveProject(p);
    }
    const message =
      kind === "sequence"
        ? "All included shots are ready. Export your longer film."
        : kind === "video"
          ? "Your new take is saved."
          : "New frame saved. Ready for motion.";
    $("#jobStatus").innerHTML =
      `<div class="job-success">${icon("check-circle-2")} ${message}</div>`;
    toast(message);
  } catch (err) {
    if (err.name === "AbortError") {
      $("#jobStatus").innerHTML =
        "<p>Stopped waiting. Completed clips are saved. The current provider job may still finish; quota may not be refunded. Start remaining shots when you are ready.</p>";
    } else {
      lastError = err;
      $("#jobStatus").innerHTML =
        `<div class="job-error"><strong>${err.kind === "quota" ? "The free GPU allowance is used up." : "Generation stopped."}</strong><p>${esc(err.message)}</p><p>Saved frames and clips are kept. Start remaining shots later to continue from the first unfinished shot.</p><button class="text-button" id="quotaHelp">${err.kind === "quota" ? "Free quota & account options" : "Generation help"}</button></div>`;
      $("#quotaHelp").onclick = openConnection;
    }
  } finally {
    clearInterval(ticker);
    job = null;
    renderPanel();
    renderTimeline();
    showShot();
    updateMeta();
    refresh();
  }
}

function openConnection() {
  modal(
    "Free generation, with clear limits.",
    "Pawcast does not charge for generation or hold a paid provider key.",
    `<div class="provider-list"><div><span>${icon("film")}</span><div><strong>Motion · Wan 2.2</strong><p>Real image-to-video generation. Up to 5 seconds per take, 480 × 832 source resolution.</p><a href="https://huggingface.co/spaces/prithivMLmods/Wan2.2-Fast" target="_blank" rel="noopener">Open provider ${icon("external-link")}</a></div></div><div><span>${icon("image")}</span><div><strong>Scenes · FLUX.2 Klein</strong><p>Reference-based image editing. Retains the duo while changing location and action.</p><a href="https://huggingface.co/spaces/Upsampler/flux-2-klein-4b" target="_blank" rel="noopener">Open provider ${icon("external-link")}</a></div></div></div><div class="brief-note"><strong>Shared research GPUs have daily limits.</strong><p>Anonymous allowance is small and shared by IP. Wan reserves 120 GPU seconds before starting, so even unused quota may be too small for another clip. Image and video generation share that allowance. Queues and availability are controlled by Hugging Face.</p><p>Editing, sample footage, imports and exports remain available when the GPU quota is exhausted.</p></div><div class="account-box"><h3>${connected() ? "Free account connected" : "Optional: use a free Hugging Face account"}</h3><p>Free accounts have a larger daily allowance. A read token is sent only to Hugging Face and the two Spaces above, kept in memory, and forgotten when you reload. PRO and organization tokens are rejected to prevent metered overage.</p>${connected() ? `<p>${esc(accountName)}</p><button class="button quiet full" id="disconnect">Disconnect account</button>` : `<label class="field-label" for="hfToken">Free account read token</label><input type="password" id="hfToken" placeholder="hf_…" autocomplete="off" spellcheck="false"><button class="button quiet full" id="connectHF">Connect free account</button><p class="micro"><a href="https://huggingface.co/settings/tokens" target="_blank" rel="noopener">Get a read token on Hugging Face</a>. Never use a token with write access.</p>`}<p id="connectionResult" role="status"></p></div>`,
  );
  if ($("#connectHF"))
    $("#connectHF").onclick = async () => {
      const token = $("#hfToken").value.trim();
      $("#connectHF").disabled = true;
      try {
        const result = await connectFreeAccount(token);
        accountName = result.name;
        $("#hfToken").value = "";
        openConnection();
        toast("Free account connected for this browser session.");
      } catch (err) {
        $("#connectionResult").textContent = err.message;
        $("#connectHF").disabled = false;
      }
    };
  if ($("#disconnect"))
    $("#disconnect").onclick = () => {
      disconnect();
      accountName = "";
      openConnection();
    };
}
function openHelp() {
  modal(
    "From a little idea to a real film.",
    "Pawcast uses generative image and video models, then edits the footage in your browser.",
    `<div class="help-steps"><div><span>1</span><h3>Choose your duo</h3><p>Start with the cats or dogs, or import one image containing your own two characters.</p></div><div><span>2</span><h3>Direct the scene</h3><p>Choose a detailed reference frame. Describe a location and one clear action for each animal. Reimagine frame creates a new scene from the master cast image.</p></div><div><span>3</span><h3>Generate real motion</h3><p>Use Make it longer to continue a clip into a 15, 30 or 60-second film, or choose a duration in Story brief for a new story. Generate remaining shots runs the queue in order and saves each result. Start it again after an interruption to skip completed footage. Keep this tab open.</p></div><div><span>4</span><h3>Make the final cut</h3><p>Arrange shots, trim clips, add captions and a soundtrack, then export MP4. Copy the post caption and attach the film in X.</p></div></div><div class="brief-note"><strong>What to expect</strong><p>Generative models can drift in identity or produce imperfect paws and props. Short, specific actions work best. The free shared GPUs have quotas and no uptime guarantee; every visitor can still edit and export the included real footage.</p></div><button class="button quiet full" id="helpSettings">Generation settings & free account</button>`,
  );
  $("#helpSettings").onclick = openConnection;
}
function openPrivacy() {
  modal(
    "Your films, your device.",
    "No Pawcast account. No analytics. No server holding your projects.",
    `<div class="prose"><p>Projects and media are saved in local browser storage. Clearing site data removes them. Use Back up to export a portable project with its media.</p><p>When you choose Reimagine frame, Generate video or Generate remaining shots, the selected image and prompt are sent directly to the named public Hugging Face Space. Do not upload private material you do not want processed there. Third-party retention and policies apply.</p><p>Optional Hugging Face credentials remain in memory and are sent only to Hugging Face and the two generation Spaces. They are not saved in local storage, project backups, or Pawcast servers.</p><p>Sample characters and first frames were originally created with OpenAI image generation. Sample motion was generated with Wan 2.2. The greenhouse reference was edited with FLUX.2 Klein. No footage, music or characters were taken from the reference YouTube channel. Synthesized music is original.</p><p>Code is MIT licensed. Model providers and library licenses are listed in the <a href="https://github.com/Jameslovecs/pawcast-studio" target="_blank" rel="noopener">public repository</a>. Pawcast is an independent project, unaffiliated with Maoziqi, Hugging Face or X.</p></div>`,
  );
}
function openExport() {
  if (guard()) return;
  stop();
  const shots = selectedShots(p),
    missing = shots.filter((s) => !s.video);
  if (!shots.length) {
    toast("Include at least one shot in the Finish panel.");
    return;
  }
  if (missing.length) {
    modal(
      "A few shots need motion.",
      "Every included shot needs a video before the film can be exported.",
      `<div class="missing-list">${missing.map((s) => `<p>${icon("image")} ${esc(s.title)}</p>`).join("")}</div><p>Generate or import footage for these shots, or exclude them in Finish. Your ready clips can also be exported on their own.</p><button class="button primary full" id="exportReady" ${readyShots(p).length ? "" : "disabled"}>Export only ready shots (${readyShots(p).length})</button>`,
    );
    $("#exportReady").onclick = () => exportDialog(true);
    return;
  }
  exportDialog(false);
}
function exportDialog(onlyReady) {
  const film = validateProject(structuredClone(p));
  if (onlyReady)
    film.shots.forEach((s) => {
      if (!s.video) s.enabled = false;
    });
  modal(
    "Ready for the big little screen.",
    "Your actual footage, assembled into a shareable film.",
    `<div class="export-summary"><strong>${esc(film.title)}</strong><span>${selectedShots(film).length} shot${selectedShots(film).length === 1 ? "" : "s"} · ${durationOf(film).toFixed(1)}s · ${film.ratio}</span></div><div class="two-fields"><div><label class="field-label" for="exportFormat">Format</label><select id="exportFormat"><option value="mp4">MP4 · H.264</option><option value="webm">WebM · VP9</option></select></div><div><label class="field-label" for="exportSize">Export size</label><select id="exportSize"><option value="720">720p</option><option value="1080">1080p</option></select></div></div><p class="micro">Export size does not add detail to lower-resolution sources. Original source audio is replaced by the selected soundtrack. Use desktop Chrome or Edge for the widest codec support.</p><div id="exportArea"><button class="button primary full" id="renderFilm">${icon("download")} Render film</button></div><div class="export-extras"><button class="text-button" id="downloadSrt">Download captions (.srt)</button><button class="text-button" id="downloadRaw">Download selected source clip</button></div>`,
  );
  $("#downloadSrt").onclick = () =>
    download(
      new Blob([subtitleFile(film)], { type: "text/plain" }),
      `${basename()}.srt`,
    );
  $("#downloadRaw").onclick = async () => {
    if (!shot().video) {
      toast("Selected shot has no video.");
      return;
    }
    download(await assetBlob(shot().video), `${basename()}-source.mp4`);
  };
  $("#renderFilm").onclick = () => startExport(film);
}
async function startExport(film) {
  const format = $("#exportFormat").value,
    quality = Number($("#exportSize").value),
    controller = new AbortController();
  exporting = true;
  $("#exportFormat").disabled = true;
  $("#exportSize").disabled = true;
  $("#exportArea").innerHTML =
    '<div class="export-progress"><div><strong id="progressPct">0%</strong><span id="progressLabel">Preparing frames…</span></div><progress id="progress" value="0" max="1"></progress><p>Keep this tab open while your film renders.</p><button class="button quiet full" id="cancelExport">Cancel export</button></div>';
  $("#cancelExport").onclick = () => controller.abort();
  updateMeta();
  try {
    const { exportFilm } = await import("./export.js");
    const result = await exportFilm(film, {
      format,
      quality,
      signal: controller.signal,
      onProgress: (v, label) => {
        $("#progress").value = v;
        $("#progressPct").textContent = `${Math.round(v * 100)}%`;
        $("#progressLabel").textContent = label;
      },
    });
    if (lastExport) URL.revokeObjectURL(lastExport.url);
    lastExport = { ...result, url: URL.createObjectURL(result.blob) };
    $("#exportArea").innerHTML =
      `<div class="export-success"><div>${icon("check-circle-2")} Your film is ready.</div><video controls playsinline src="${lastExport.url}" aria-label="Exported film"></video><p>${result.width} × ${result.height} · ${result.duration.toFixed(1)}s · ${size(result.blob.size)}</p><button class="button primary full" id="downloadFilm">${icon("download")} Download ${format.toUpperCase()}</button><button class="button quiet full" id="copyExportPost">${icon("copy")} Copy X caption</button></div>`;
    $("#downloadFilm").onclick = () =>
      download(result.blob, `${basename()}.${format}`);
    $("#copyExportPost").onclick = () =>
      copy(p.postCaption, "Caption copied. Attach your downloaded film in X.");
    refresh();
  } catch (err) {
    $("#exportArea").innerHTML =
      `<div class="job-error"><strong>${err.name === "AbortError" ? "Export cancelled." : "The export did not finish."}</strong><p>${err.name === "AbortError" ? "Your project and source clips are safe." : esc(err.message)}</p><button class="button quiet full" id="retryExport">Back to export options</button></div>`;
    $("#retryExport").onclick = () => exportDialog(false);
  } finally {
    exporting = false;
    updateMeta();
  }
}
async function backup() {
  if (guard()) return;
  persist();
  toast("Preparing your portable project…");
  try {
    download(await backupProject(p), `${basename()}.pawcast`);
    toast("Project backup downloaded with generated and imported media.");
  } catch (err) {
    toast(err.message);
  }
}
function productionBrief() {
  const text = `PAWCAST CINEMA — ${p.title}\n\nSTORY\n${p.topic}\n\nCAST\n${p.cast.name}\n${p.cast.description}\n\n${p.shots.map((s, i) => `SHOT ${i + 1}: ${s.title} (${s.duration.toFixed(2)}s requested)\nFIRST FRAME\n${s.continueFrom ? `Use the final frame at the trimmed out-point of shot ${p.shots.findIndex((x) => x.id === s.continueFrom) + 1}; keep the same scene and characters.` : framePrompt(p, s)}\n\nMOTION PROMPT\n${motionPrompt(p, s)}\n\nCAPTION\n${s.caption}\n`).join("\n")}\nX POST\n${p.postCaption}`;
  modal(
    "Your production brief.",
    "Character direction, scene prompts and captions in one place.",
    `<textarea class="copy-area tall" readonly>${esc(text)}</textarea><div class="dialog-actions"><button class="button quiet" id="copyBrief">${icon("copy")} Copy</button><button class="button primary" id="downloadBrief">${icon("download")} Download .txt</button></div>`,
    true,
  );
  $("#copyBrief").onclick = () => copy(text);
  $("#downloadBrief").onclick = () =>
    download(
      new Blob([text], { type: "text/plain" }),
      `${basename()}-production.txt`,
    );
}
$$("[data-panel]").forEach(
  (b) =>
    (b.onclick = () => {
      if (guard()) return;
      panel = b.dataset.panel;
      renderPanel();
    }),
);
$("#newFilm").onclick = openNew;
$("#navStudio").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
$("#navLibrary").onclick = openLibrary;
$("#navProjects").onclick = openProjects;
$("#addShot").onclick = openLibrary;
$("#extendFilm").onclick = openExtend;
$("#generateRemaining").onclick = openSequence;
$("#editCast").onclick = () => {
  panel = "cast";
  renderPanel();
};
$("#connection").onclick = openConnection;
$("#footerSettings").onclick = openConnection;
$("#help").onclick = openHelp;
$("#privacy").onclick = openPrivacy;
$("#storyBrief").onclick = openBrief;
$("#filmTitle").oninput = (e) => {
  p.title = e.target.value;
  changed();
};
$("#postCaption").oninput = (e) => {
  p.postCaption = e.target.value;
  changed();
};
$("#ratio").onchange = (e) => {
  p.ratio = e.target.value;
  changed();
  showShot();
};
$("#generate").onclick = () => runGeneration("video");
$("#backup").onclick = backup;
$("#exportTop").onclick = openExport;
$("#importClip").onclick = () => chooseFile("clip");
$("#promptPack").onclick = productionBrief;
$("#copyPost").onclick = () => copy(p.postCaption, "X caption copied.");
$("#openX").onclick = () => {
  if (p.postCaption.length > 280) {
    toast("Shorten the caption to 280 characters for a standard X post.");
    $("#postCaption").focus();
    return;
  }
  window.open(
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(p.postCaption)}`,
    "_blank",
    "noopener,noreferrer",
  );
};
$("#play").onclick = () => playFilm(true);
$("#screenPlay").onclick = () => playFilm(false);
$("#scrub").oninput = (e) => {
  stop();
  $("#player").currentTime = Number(e.target.value);
};
$("#sound").onclick = () => {
  muted = !muted;
  $("#sound").innerHTML = icon(muted ? "volume-x" : "volume-2");
  $("#sound").setAttribute(
    "aria-label",
    muted ? "Enable soundtrack" : "Mute soundtrack",
  );
  $("#sound").setAttribute("aria-pressed", String(!muted));
  refresh();
  if (muted) audio.stop();
  else if (playing)
    audio
      .play({ ...p, duration: Math.max(durationOf(p), 1) }, 0)
      .catch(() => {});
};
window.addEventListener("beforeunload", (ev) => {
  persist();
  if (busy()) {
    ev.preventDefault();
    ev.returnValue = "";
  }
});
document.addEventListener("keydown", (ev) => {
  if (
    $("#modal").open ||
    ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
      document.activeElement?.tagName,
    )
  )
    return;
  if (ev.code === "Space") {
    ev.preventDefault();
    playFilm(true);
  }
  if (!busy() && ["ArrowLeft", "ArrowRight"].includes(ev.code)) {
    ev.preventDefault();
    selectShot(selected + (ev.code === "ArrowLeft" ? -1 : 1));
  }
});
syncProject();
persist();
refresh();
