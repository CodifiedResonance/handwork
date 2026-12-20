const requestSkills=['Woodwork','Construction','Gardening','Bike repair','Sewing','Plumbing','Welding','Carpentry & joinery','Bricklaying','Plastering','Painting & decorating','Tiling','Home repairs','Electrical installation','Furniture restoration','Upholstery','Motor mechanics','Roofing','Stone masonry','Landscaping','Dry stone walling','Blacksmithing','Pottery','Leatherwork','Baking','Cooking','Beekeeping'];
const requestAreas=['Leeds','Bradford','Calderdale','Kirklees','Wakefield'];
const requestTimes=['Saturdays','Sundays','Weekday evenings','Weekday daytime'];
const targetCount=12;
// Cleans a search that found nothing before it is counted. Returns '' for anything
// that could identify someone (email addresses, long numbers) or is too short to be useful.
function missTerm(text){
 const raw=String(text??'');
 if(raw.includes('@')||/\d{5,}/.test(raw.replace(/\s/g,'')))return '';
 const term=raw.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}&' -]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,60).trim();
 return term.length>=3?term:''
}
