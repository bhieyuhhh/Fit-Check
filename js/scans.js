// js/scans.js
async function saveScan(file, result) {
  // result = { name:'Polo', gender:'Male', category:'Tops', confidence:96 }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');

  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = user.id + '/' + Date.now() + '-' + safe;

  // 1) upload the image
  const up = await supabase.storage.from('scan-images').upload(path, file, {
    contentType: file.type, upsert: false
  });
  if (up.error) throw up.error;

  // 2) save the row
  const ins = await supabase.from('scans').insert({
    name: result.name,
    gender: result.gender,
    category: result.category || null,
    confidence: result.confidence || null,
    file_name: file.name,
    image_path: path
  }).select('id').single();
  if (ins.error) throw ins.error;

  return ins.data.id;   // the new scan's id
}