/* titles.js: what your score makes you. Each line is: points needed, title, what the ending screen says, colour of the bone.
   The first steps are 500 points, then every 1,000 up to 10,000. After that come the rare ones, for beating the pack. Change the words freely; keep titles under 17 letters so they fit. */
(function (root) {
  const TITLES = [
    [0, 'Chew Toy', 'You squeaked. They loved it.', '#c79a6b'],
    [500, 'Soggy Stick', 'A bit chewed, a bit drooly. Keep going.', '#9fae86'],
    [1000, 'Good Log', 'Alright! That earns a belly rub.', '#8cc863'],
    [2000, 'Ball Chaser', 'Now you can keep up with the big dogs.', '#cfdc3f'],
    [3000, 'Bone Collector', 'You dug up some serious points.', '#e9d3a0'],
    [4000, 'Bark Ranger', 'There is a new sheriff in this park.', '#58b59a'],
    [5000, 'Pack Leader', 'All the other sticks look up to you.', '#5aa7dc'],
    [6000, 'Off the Leash', 'Nobody can hold you back.', '#f29b2c'],
    [7000, 'Best in Show', 'Blue ribbon. Shiny bark. Zero splinters.', '#5577d8'],
    [8000, 'Top Dog', "Not bad for someone who isn't a dog.", '#e2503a'],
    [9000, "Sebastian's Boss", 'Sit, Sebastian. Good boy.', '#a65fc4'],
    [10000, 'Dog Park Legend', 'They are naming a tree after you.', '#ffc93c'],
    [20000, 'Pack Tamer', 'All three of them sit when you walk in.', '#ff8fb8'],
    [30000, 'Alpha Log', 'The pack has a new leader. It has bark.', '#ff7a45'],
    [50000, 'King of the Park', 'Even the squirrels bow.', '#c58bff'],
    [100000, 'The Golden Log', 'They said it could not be done. Woof.', '#ffe14d'],
  ].map(([from, name, line, col], i) => ({ i, from, name, line, col }));
  const titleFor = (score) => TITLES.reduce((a, q) => (score >= q.from ? q : a), TITLES[0]);
  if (typeof module !== 'undefined') module.exports = { TITLES, titleFor }; else { root.T3 = root.T3 || {}; Object.assign(root.T3, { TITLES, titleFor }); }
})(typeof window !== 'undefined' ? window : globalThis);
