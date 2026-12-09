import { validateProject } from './story.js';
const KEY='pawcast.projects.v1',DRAFT='pawcast.draft.v1';
export function getProjects(){try{return JSON.parse(localStorage.getItem(KEY)||'[]').filter(x=>x&&x.project).map(x=>({...x,project:validateProject(x.project)}));}catch{return [];}}
export function saveProject(project){const list=getProjects();const at=list.findIndex(x=>x.project.id===project.id);const entry={project:validateProject(project),savedAt:new Date().toISOString()};if(at>=0)list[at]=entry;else list.unshift(entry);localStorage.setItem(KEY,JSON.stringify(list.slice(0,50)));saveDraft(project);return entry;}
export function saveDraft(p){localStorage.setItem(DRAFT,JSON.stringify(validateProject(p)));}
export function getDraft(){try{const raw=localStorage.getItem(DRAFT);return raw?validateProject(JSON.parse(raw)):null;}catch{return null;}}
export function deleteProject(id){localStorage.setItem(KEY,JSON.stringify(getProjects().filter(x=>x.project.id!==id)));return clearStoredMedia(id);}
function database(){return new Promise((resolve,reject)=>{const req=indexedDB.open('pawcast-media',1);req.onupgradeneeded=()=>req.result.createObjectStore('clips');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function transaction(mode,action){const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('clips',mode);const req=action(tx.objectStore('clips'));let result;req.onsuccess=()=>result=req.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export const putMedia=(id,index,file)=>transaction('readwrite',store=>store.put(file,`${id}:${index}`));
export const getMedia=(id,index)=>transaction('readonly',store=>store.get(`${id}:${index}`));
export const deleteMedia=(id,index)=>transaction('readwrite',store=>store.delete(`${id}:${index}`));
export const clearStoredMedia=id=>Promise.all([0,1,2,3].map(i=>deleteMedia(id,i)));
