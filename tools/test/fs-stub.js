// stateful in-memory firestore stub (string source for route fulfill)
module.exports=`
const DB=window.__DB=window.__DB||{};const subs=[];let n=0;
const col=(p)=>DB[p]=DB[p]||{};
export const getFirestore=()=>({});export const initializeApp=()=>({});export const getAuth=()=>({});
export const collection=(_,p)=>({_c:p});
export const doc=(a,p,id)=>a&&a._c?{_c:a._c,id:id||('a'+(++n))}:{_c:p,id:String(id)};
const ds=(c,id)=>({id,exists:()=>true,data:()=>JSON.parse(JSON.stringify(col(c)[id]))});
const qs=c=>({docs:Object.keys(col(c)).map(id=>ds(c,id)),size:Object.keys(col(c)).length,empty:!Object.keys(col(c)).length,forEach(f){this.docs.forEach(f)}});
const notify=c=>subs.filter(s=>s.c===c).forEach(s=>s.cb(qs(c)));
export const query=(r)=>r;export const where=()=>({});export const orderBy=()=>({});export const limit=()=>({});
export const getDocs=async r=>qs(r._c);
export const getDoc=async r=>col(r._c)[r.id]?ds(r._c,r.id):{exists:()=>false,data:()=>undefined,id:r.id};
export const setDoc=async(r,d,o)=>{col(r._c)[r.id]=o&&o.merge?{...(col(r._c)[r.id]||{}),...d}:d;notify(r._c)};
export const updateDoc=async(r,d)=>{col(r._c)[r.id]={...(col(r._c)[r.id]||{}),...d};notify(r._c)};
export const addDoc=async(r,d)=>{const id='a'+(++n)+Date.now();col(r._c)[id]=d;notify(r._c);return{id}};
export const deleteDoc=async r=>{delete col(r._c)[r.id];notify(r._c)};
export const onSnapshot=(r,cb,eb)=>{const s={c:r._c,cb};subs.push(s);if(r.id!==undefined&&r._c){setTimeout(()=>cb(col(r._c)[r.id]?ds(r._c,r.id):{exists:()=>false,data:()=>undefined}),5)}else setTimeout(()=>cb(qs(r._c)),5);return()=>{}};
export const runTransaction=async(db,f)=>f({get:getDoc,set:setDoc,update:updateDoc});
export const serverTimestamp=()=>Date.now();export const increment=n=>n;
export const writeBatch=()=>{const ops=[];return{set:(r,d,o)=>ops.push(()=>setDoc(r,d,o)),update:(r,d)=>ops.push(()=>updateDoc(r,d)),delete:r=>ops.push(()=>deleteDoc(r)),commit:async()=>{for(const o of ops)await o()}}};
export const onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(null),0);return()=>{}};export const signInWithEmailAndPassword=async()=>{};
`;
