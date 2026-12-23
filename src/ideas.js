// Each idea can be switched on in the 3D model. cam: [camera x,y,z, target x,y,z]
export const IDEAS = [
  { id: 'shades', t: 'Timber sunshades for the rear bedrooms', why: 'By the site plan the back of the house faces west, so all four bedrooms take the hot afternoon sun. The upper two have 8 ft glazed doors.', what: 'Slatted screens on the balcony and louvred hoods over the lower windows.', cam: [-16, 17, -38, 12, 11, 4], hour: 15.5 },
  { id: 'solar', t: 'Solar panels on the main roof', why: 'The top roof is the largest and highest on the house, so no other part of the house shades it. It slopes gently towards the road.', what: '16 panels drawn. An installer needs to confirm the number, the roof load and the output.', cam: [40, 48, 62, 12, 24, 18], hour: 10 },
  { id: 'pergola', t: 'Pergola over the open terrace', why: 'The slab above the car porch is 10 by 18 ft of open concrete. It will be too hot to use in the middle of the day.', what: 'Steel posts, timber slats and an outdoor dining table.', cam: [46, 27, 82, 19, 13, 48], hour: 16 },
  { id: 'court', t: 'Water garden beside the dining room', why: 'The dining doors open into a sheltered corner between the kitchen and the bedrooms, already covered by the upper floor.', what: 'A shallow pond, a deck and a bench, so the dining room looks out on something green.', cam: [-17, 19, 29, 1, 3, 20.5], hour: 10 },
  { id: 'screen', t: 'Breeze-block screen on the verandah', why: 'The front door opens straight onto the driveway side.', what: 'A patterned block screen gives privacy and still lets air through.', cam: [-9, 7, 56, 7, 5, 42], hour: 9 },
  { id: 'stairlight', t: 'Tall windows for the staircase', why: 'The north wall is blank for its full 43 ft, and the stairs have no window of their own.', what: 'Three slot windows along the stairs. This wall is only 3 ft 6 in from the boundary, so ask the local authority whether openings are allowed.', cam: [54, 17, -6, 25, 14, 17], hour: 9 },
  { id: 'planters', t: 'Planter boxes on the terrace and balcony', why: 'Plants soften the railings and cool the slab.', what: 'Long boxes along the edges. Wet soil is heavy, so the engineer should include it in the slab design.', cam: [42, 25, 80, 19, 12, 48], hour: 9 },
  { id: 'raintank', t: 'Rainwater tank for the garden', why: 'Seven separate roofs already drain to gutters.', what: 'A tank by the south wall, fed by the rear downpipe. Use it for watering, washing and cleaning.', cam: [-19, 15, -9, 0, 5, 10], hour: 10 },
];

export const STYLES = {
  'As designed': { wall: '#f3f1ec', roof: '#b4472f', trim: '#8e2a24', accent: '#35383b', frame: '#4b2c1b', feature: 'stone' },
  'Tropical modern': { wall: '#e8e6df', roof: '#54585a', trim: '#2f3335', accent: '#6b4427', frame: '#6b4427', feature: 'timber' },
  'Soft grey': { wall: '#cfd3d3', roof: '#3f464b', trim: '#2b3033', accent: '#f0f0ee', frame: '#23272a', feature: 'plain' },
  'Colonial': { wall: '#f1dfb4', roof: '#a8452e', trim: '#f4f1ea', accent: '#f4f1ea', frame: '#2f5b4c', feature: 'plain' },
  'Brick and black': { wall: '#efeeeb', roof: '#33373a', trim: '#1d2022', accent: '#1d2022', frame: '#1d2022', feature: 'brick' },
};
export const SWATCHES = {
  wall: [['White', '#f3f1ec'], ['Sand', '#e2d3b8'], ['Light grey', '#cfd3d3'], ['Sage', '#b9c4ae'], ['Pale yellow', '#f1dfb4'], ['Clay pink', '#dcb7a2']],
  roof: [['Clay red', '#b4472f'], ['Terracotta', '#c96f45'], ['Brown', '#6f4a39'], ['Charcoal', '#3f464b'], ['Moss', '#5d6b52']],
  frame: [['Dark timber', '#4b2c1b'], ['Teak', '#8a5a33'], ['Black', '#1d2022'], ['White', '#f0f0ee'], ['Green', '#2f5b4c']],
  accent: [['Charcoal', '#35383b'], ['Timber', '#6b4427'], ['White', '#f0f0ee'], ['Black', '#1d2022']],
};
