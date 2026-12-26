// Rare spoken lines. Most of the time people only show icons.
export const LINES = {
  argue: {
    mum: ['I have two hands!', 'Not in front of customers!', 'Your father was like this too.', 'I said I had it!', 'Who raised you? Oh. Me.'],
    dan: ['I literally said "got it".', 'Table four is RIGHT there.', 'Do you want my job?', 'I am smiling. This is my smile.', 'We talked about this!'],
    toby: ['It\'s called char.', 'You never let me cook!', 'I was GETTING to it.', 'Chef\'s kiss, actually.', 'Okay, Gordon.'],
    gary: ['In Tokyo, they would weep.', 'You can\'t rush art.', 'I don\'t do dishes.', 'I trained for this. Online.', 'Do you know who I am?'],
  },
  help: {
    mum: ['Move over, I\'ll help.', 'Together, quick quick!', 'Good boy.'],
    dan: ['I\'ve got this side.', 'Go, go, team!', 'Tag me in.'],
    toby: ['Two chefs, one dream.', 'I got you.', 'Wait, this is fun?'],
    gary: ['Watch and learn.', 'Fine. But I lead.'],
  },
  both: ['You too?', 'I thought YOU were...', 'Oh. We both...', 'Three hands, one roll.'],
  burnt: ['It\'s smoky flavour!', 'Extra crispy!', 'New menu item?'],
  wonkyRoll: ['It has personality.', 'Rustic!', 'Eat it fast.'],
  wasabiBomb: ['Was that the avocado?'],
  droppedFood: ['Five second rule?', 'The floor is hungry.'],
  droppedPlate: ['...opa?', 'That one was old anyway.'],
  smashed: ['We had too many.', '...opa?'],
  forgotDocket: ['Did I write that down?'],
  wrongTable: ['Who had the... nobody?'],
  fixedItWorse: ['It was like that.'],
  forgotSwitch: ['It was never on.'],
  perfect: ['Did *I* make that?', 'Someone take a photo!', 'Put it in a museum.'],
  makeup: { mum: ['Eat something.', 'I cut you some fruit.'], dan: ['Sorry. Dumb day.', 'We good?'], toby: ['My bad.', 'I saved you a gyoza.'], gary: ['I forgive you.'] },
  remembered: ['Oh no.', 'THE THING!', 'I forgot the—'],
  joke: ['Why did the tuna...', 'Rice to meet you.', 'That\'s how I roll.', 'Soy sorry.'],
  leave: ['I\'ll just get a kebab.', 'I\'ve aged.', 'Unbelievable.', 'One star.'],
};
export const say = (s, a, key) => {
  let l = LINES[key];
  if (l && !Array.isArray(l)) l = l[a.id];
  if (l) s.say(a, s.rng.pick(l));
};
