(() => {
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dateLabel=d=>{if(!d)return '';const x=new Date(d+'T00:00:00');return isNaN(x)?'':x.toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'});};
  const tagLabel=p=>p.category==='news'?'ข่าวสาร':p.category==='article'?'บทความ':({'award':'รางวัล','expo':'งานแสดง','course':'คอร์สเรียนรู้และฝึกอบรมปลูกผัก','school':'โรงเรียน','visit':'เยี่ยมชม','customer':'ลูกค้า','community':'ชุมชน'}[p.subcategory]||'กิจกรรม');
  function card(p){
    const label=tagLabel(p), type=p.category||'activity', sub=p.subcategory||'activity';
    const img=p.cover_image||'assets/images/farm-greenhouse.webp';
    const date=dateLabel(p.event_date);
    return `<a class="act-card" data-type="${esc(type)}" data-subcat="${esc(sub)}" data-cat="${esc(type==='activity'?sub:type)}" href="activity-detail.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.title)}">
      <div class="act-thumb" style="--bg:url('${esc(img)}')"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/farm-greenhouse.webp';this.parentNode.classList.remove('is-port')"><span class="act-tag">${esc(label)}</span></div>
      <div class="act-body">${date?`<time datetime="${esc(p.event_date)}">${esc(date)}</time>`:''}<h3>${esc(p.title)}</h3><p>${esc(p.summary||'')}</p><span class="act-more">อ่านรายละเอียด <b>→</b></span></div>
    </a>`;
  }
  document.addEventListener('DOMContentLoaded', async()=>{
    const grid=document.getElementById('actGrid');
    if(!grid)return;
    const status=document.getElementById('supabaseStatus');
    try{
      const client=window.getCivioSupabase();
      const {data,error}=await client.from('posts').select('id,title,category,subcategory,summary,content,cover_image,event_date').order('event_date',{ascending:false,nullsFirst:false});
      if(error)throw error;
      if(!Array.isArray(data)||data.length===0){if(status){status.textContent='ยังไม่มีข้อมูลใน Supabase จึงแสดงรายการตัวอย่างเดิม';status.classList.add('is-error');}return;}
      grid.innerHTML=data.map(card).join('');
      grid.querySelectorAll('.act-thumb img').forEach(img=>{
        const markPortrait=()=>{if(img.naturalWidth&&img.naturalHeight>img.naturalWidth*1.08)img.parentElement?.classList.add('is-port');};
        if(img.complete)markPortrait();else img.addEventListener('load',markPortrait,{once:true});
      });
      if(status)status.textContent=`แสดงข้อมูลจาก Supabase ${data.length} รายการ`;
      window.dispatchEvent(new Event('civio-posts-rendered'));
    }catch(err){
      console.error('CiViO Supabase list:',err);
      if(status){status.textContent='เชื่อมต่อ Supabase ไม่สำเร็จ ระบบจึงแสดงข้อมูลเดิม กรุณาตรวจสอบ config และสิทธิ์ฐานข้อมูล';status.classList.add('is-error');}
    }
  });
})();
