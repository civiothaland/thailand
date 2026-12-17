(() => {
 const qs=new URLSearchParams(location.search);const id=qs.get('id');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const dateLabel=d=>{if(!d)return '';const x=new Date(d+'T00:00:00');return isNaN(x)?'':x.toLocaleDateString('th-TH',{day:'numeric',month:'long',year:'numeric'});};
 const catLabel=p=>p.category==='news'?'ข่าวสาร':p.category==='article'?'บทความ':({'award':'รางวัล','expo':'งานแสดง','course':'คอร์สเรียนรู้และฝึกอบรมปลูกผัก','school':'โรงเรียน','visit':'เยี่ยมชม','customer':'ลูกค้า','community':'ชุมชน'}[p.subcategory]||'กิจกรรม');
 const setMeta=(selector,attr,value)=>{let el=document.querySelector(selector);if(!el){el=document.createElement('meta');let [kind,val]=selector.match(/\[(name|property)="([^"]+)"\]/).slice(1);el.setAttribute(kind,val);document.head.appendChild(el);}el.setAttribute(attr,value);};
 const renderCard=p=>`<a class="act-card" href="activity-detail.html?id=${encodeURIComponent(p.id)}"><div class="act-thumb"><img src="${esc(p.cover_image||'assets/images/farm-greenhouse.webp')}" alt="${esc(p.title)}" loading="lazy"><span class="act-tag">${esc(catLabel(p))}</span></div><div class="act-body">${p.event_date?`<time datetime="${esc(p.event_date)}">${esc(dateLabel(p.event_date))}</time>`:''}<h3>${esc(p.title)}</h3><p>${esc(p.summary||'')}</p><span class="act-more">อ่านรายละเอียด →</span></div></a>`;
 document.addEventListener('DOMContentLoaded',async()=>{
  if(!id){document.getElementById('postTitle').textContent='ไม่พบรหัสเนื้อหา';document.getElementById('postContent').textContent='กรุณากลับไปเลือกกิจกรรมหรือบทความจากหน้ารวม';return;}
  try{
   const client=window.getCivioSupabase();
   const {data:p,error}=await client.from('posts').select('id,title,category,subcategory,summary,content,cover_image,event_date').eq('id',id).single();
   if(error)throw error;
   const d=dateLabel(p.event_date),label=catLabel(p);
   document.title=`${p.title} | CiViO Thailand`;
   document.getElementById('postTitle').textContent=p.title||'';
   document.getElementById('postChip').textContent=label;
   document.getElementById('postCrumb').textContent=label;
   document.getElementById('postDate').textContent=d?`📅 ${d}`:'';
   document.getElementById('postFactCategory').textContent=label;
   document.getElementById('postFactDate').textContent=d||'ไม่ระบุ';
   document.getElementById('postFactAuthor').textContent='CiViO Thailand';
   const cover=p.cover_image||'assets/images/farm-greenhouse.webp';
   const im=document.getElementById('postCoverImage');im.src=cover;im.alt=p.title||'CiViO Thailand';
   document.getElementById('postCover').classList.toggle('is-port',false);
   const safe=window.DOMPurify?DOMPurify.sanitize(p.content||`<p>${esc(p.summary||'ยังไม่มีเนื้อหา')}</p>`,{USE_PROFILES:{html:true}}):`<p>${esc(p.summary||'ยังไม่มีเนื้อหา')}</p>`;
   const box=document.getElementById('postContent');box.innerHTML=safe;
   // เนื้อหาที่บันทึกไว้มีกรอบ .ad-text ของตัวเอง: แกะออกเพื่อไม่ให้ระยะขอบซ้อนสองชั้น
   const only=box.children.length===1&&box.firstElementChild.classList.contains('ad-text')?box.firstElementChild:null;
   if(only)box.replaceChildren(...only.childNodes);
   setMeta('meta[name="description"]','content',p.summary||p.title);
   setMeta('meta[property="og:title"]','content',p.title+' | CiViO Thailand');
   setMeta('meta[property="og:description"]','content',p.summary||p.title);
   setMeta('meta[property="og:image"]','content',new URL(cover,location.href).href);
   let canonical=document.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical);}canonical.href=location.origin+location.pathname+'?id='+encodeURIComponent(id);
   const {data:all}=await client.from('posts').select('id,title,event_date').eq('category',p.category).order('event_date',{ascending:true,nullsFirst:true});
   const at=(all||[]).findIndex(x=>String(x.id)===String(p.id));
   if(at>=0){
    const link=(x,next)=>x?`<a${next?' class="is-next"':''} href="activity-detail.html?id=${encodeURIComponent(x.id)}"><small>${next?'ถัดไป →':'← ก่อนหน้า'}</small><span>${esc(x.title)}</span></a>`:'';
    const html=link(all[at-1],false)+link(all[at+1],true);
    const nav=document.getElementById('postPager');nav.innerHTML=html;nav.hidden=!html;
   }
   const {data:related}=await client.from('posts').select('id,title,category,subcategory,summary,cover_image,event_date').eq('category',p.category).neq('id',p.id).order('event_date',{ascending:false,nullsFirst:false}).limit(3);
   if(related?.length)document.getElementById('postRelatedGrid').innerHTML=related.map(renderCard).join('');else document.getElementById('postRelated').hidden=true;
  }catch(err){console.error(err);document.getElementById('postTitle').textContent='ไม่สามารถโหลดเนื้อหาได้';document.getElementById('postContent').textContent='กรุณาตรวจสอบการตั้งค่า Supabase การเชื่อมต่อ และสิทธิ์การอ่านข้อมูล';}
 });
})();
