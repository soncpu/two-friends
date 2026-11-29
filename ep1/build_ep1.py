#!/usr/bin/env python3
"""Episode 1 builder — "Why Does the Moon Change Shape?" (Bobo + Pip, ~20 min).

Pipeline:
  1. TTS every line (Bobo = voice A, Pip = Ironic Bookcase, both speed 110, English).
  2. Measure each line's duration with ffprobe.
  3. Lay out the timeline: head 0.30s, 0.30s gaps between lines, a 10.0s dance
     window after each act (invited by the act's last line), 0.30s after each dance.
  4. Emit:
       - ep1/timeline.json        (single source of truth: lines + dances + total)
       - src/videos/twofriends/episodes/ep1.ts  (TS data for the Remotion render)
       - ep1/audio/mix_inputs.json (for mix_ep1.py)
  5. Prints total duration + segment count (30s segments).

Numbers are written as WORDS in spoken text (TTS reads them cleanly, same rule as
the 30s honey sample). Facts checked: Moon reflects sunlight; phases = changing
sunlit portion as the Moon orbits; synodic month ~29.5 days; quarter = quarter of
the trip, half lit; same face = synchronous rotation; Moon illusion; daytime Moon;
distance ~384,400 km; receding ~3.8 cm/yr; footprints last (no wind/rain);
Moon rises ~50 min later/day; tides from lunar gravity; Moon ~1/4 Earth's size;
surface dark grey; "month" from "Moon"; no sound on the Moon (no air).
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "voice")
BOBO = "avocado_v2:vd2_r8_rep5k_3494_v068_28k_g5k"
PIP = "avocado_v2:vd2_r82_rep5k_2308_v068_28k_g5k"
SPEED = "110"

B, P = "bobo", "pip"   # speaker keys; L = laugh (punchline expression)

# Each act: (title, [ (beat_title, [(who, text, expr?), ...]), ... ])
# The act's LAST line invites the dance; a 10.0s dance window follows each act.
ACTS = [
("Act 1 — The Moon Is Playing Tricks", [
 ("Cold open", [
   (B, "Hey Pip, did you see the Moon last night?"),
   (P, "I did! It was a big, round, shiny pizza in the sky!"),
   (B, "And the night before?"),
   (P, "A thin little banana. Somebody is eating the Moon, Bobo."),
   (B, "Nobody is eating the Moon, Pip."),
   (P, "Then where did the rest of it go? Did it go on a diet?", "laugh"),
   (B, "The Moon never changes shape. Not even a little bit."),
   (P, "But I saw it! Round one night, banana the next! My eyes do not lie!"),
   (B, "Your eyes are telling the truth, and the Moon is still the same. Both things are true."),
   (P, "That makes no sense. That is the most confusing sentence you ever said."),
   (B, "Welcome to my favorite puzzle. The Moon looks different, but it never changes. Want to know why?"),
   (P, "Yes! And if the answer is magic, I am going home."),
 ]),
 ("The big rock", [
   (B, "First fact: the Moon is a giant ball of rock. A huge, grey, dusty rock."),
   (P, "A rock? In the sky? Who threw it up there?"),
   (B, "Nobody threw it. It has been up there for billions of years, going around the Earth."),
   (P, "Billions? That is a lot of birthdays."),
   (B, "And here is the trick: the Moon makes no light of its own. None. Zero. It is dark like a rock."),
   (P, "But it glows! I have seen it glow!"),
   (B, "It borrows light from the Sun. Sunlight hits the Moon, and the Moon bounces it back to us."),
   (P, "So the Moon is like a giant mirror in the sky?"),
   (B, "Exactly! A big, dusty mirror. And mirrors only shine where the light hits them."),
   (P, "Oh! So sometimes we see the shiny part, and sometimes we see the dark part!"),
   (B, "You got it faster than most grown-ups, Pip."),
 ]),
 ("The flashlight demo", [
   (B, "Imagine you are holding a ball in a dark room. I shine a flashlight on it."),
   (P, "Okay. I am holding the ball. It is a very nice ball."),
   (B, "The flashlight lights up one side of the ball. The other side stays dark. Right?"),
   (P, "Right. Half shiny, half dark. Like a cookie that is only half chocolate."),
   (B, "Now slowly turn the ball around. What do you see?"),
   (P, "The shiny part moves! Sometimes I see a little shiny bit, sometimes a lot!"),
   (B, "That is the whole secret of the Moon, Pip. The Sun is the flashlight. The Moon is the ball. And we are watching it turn."),
   (P, "So the Moon is just turning around, showing us different shiny bits?"),
   (B, "Exactly. The Moon goes around the Earth, and the sunny side turns toward us, little by little, every night."),
   (P, "I need to sit down. My brain is doing gymnastics."),
   (B, "Then let's dance like the Moon going around the Earth!"),
 ]),
]),
("Act 2 — The Phases, One By One", [
 ("New moon", [
   (B, "Let's meet the phases! Phase one: the new moon."),
   (P, "New moon? Is it a baby moon? Does it wear a tiny hat?"),
   (B, "No tiny hat. A new moon is when the Moon sits right between the Earth and the Sun."),
   (P, "So the Sun is shining on the back of the Moon, and we see the dark front?"),
   (B, "Perfect! We see the dark side, so the Moon looks like it vanished. It is there, just hiding in the dark."),
   (P, "A hiding Moon! The Moon is playing hide and seek with us!"),
   (B, "For about a day or two, yes. Then a tiny sliver of light peeks out."),
 ]),
 ("Crescent", [
   (B, "Phase two: the crescent. A thin, shiny smile in the sky."),
   (P, "It looks like a banana! Or a smile! The Moon is smiling at me!"),
   (B, "It is smiling a little more every night. The shiny part grows, night after night."),
   (P, "Like the Moon is eating light for dinner, and getting fatter?"),
   (B, "Ha! Yes, the Moon eats sunlight and grows fatter every night. That is a very good way to remember it."),
   (P, "I am great at remembering food things."),
 ]),
 ("Quarter, the confusing name", [
   (B, "Phase three: the first quarter. And here is a trick question, Pip."),
   (P, "I love trick questions! Ask me! Ask me!"),
   (B, "In the first quarter, how much of the Moon do we see lit up?"),
   (P, "A quarter! It is in the name! One quarter!"),
   (B, "Wrong! We see HALF the Moon lit up!"),
   (P, "What?! That is the worst name ever! Who named it that?!", "laugh"),
   (B, "It is called a quarter because the Moon is one quarter of the way around its trip, not because a quarter of it is lit."),
   (P, "So quarter means the trip, not the Moon. The Moon's name-makers need a meeting."),
   (B, "The Moon is halfway through growing, and we see half of it shining. Half Moon, quarter trip. Say it with me."),
   (P, "Half Moon, quarter trip. I will never forget this. Or I will forget it tomorrow."),
 ]),
 ("Gibbous", [
   (B, "Phase four: the gibbous Moon. Say it: gibbous."),
   (P, "Gibbous. Gibbous! It sounds like a sneeze! Or a funny dance!"),
   (B, "Gibbous means more than half lit, but not all the way. Big and bright, almost full."),
   (P, "So the Moon is almost done eating its sunlight dinner?"),
   (B, "Almost. One more bite to go."),
 ]),
 ("Full moon", [
   (B, "Phase five: the full moon! The whole shiny pizza!"),
   (P, "The full moon is my favorite! It is so bright I can see my shadow at night!"),
   (B, "At full moon, the Earth sits between the Sun and the Moon, and the whole face we see is lit up."),
   (P, "So the Moon is showing us its whole shiny face, like ta-da!"),
   (B, "Ta-da, exactly. And then... it starts shrinking again."),
   (P, "No! Don't shrink! Stay pizza forever!"),
   (B, "It has to shrink, Pip. The Moon always goes back around. After full, the light fades: gibbous, quarter, crescent, new... and it all starts again."),
   (P, "Round and round, forever? The Moon is a circle that never gets tired?"),
   (B, "Round and round, forever. One full trip takes about twenty-nine and a half days."),
   (P, "Twenty-nine and a half days for one moon trip. I take longer to finish my homework."),
   (B, "Then let's dance like a crescent growing into a full moon!"),
 ]),
]),
("Act 3 — Same Face, Daytime Moon, Big Moon", [
 ("The same face", [
   (B, "Here is another strange thing, Pip. We always see the same face of the Moon."),
   (P, "What? The Moon has a face? Like eyes and a nose?"),
   (B, "People call it the Man in the Moon, but really it is just the same side, always facing us."),
   (P, "The Moon never turns around? Never shows us its back?"),
   (B, "It does turn, but it turns at exactly the same speed as it goes around us. One spin per trip."),
   (P, "Like a dance partner who always faces you while you spin around the room!"),
   (B, "That is a perfect picture, Pip. The Moon is our dance partner, and it never turns its back on us."),
   (P, "I like that. The Moon is polite. It always faces us."),
   (B, "Scientists call it tidally locked. I call it the politest dance in the solar system."),
   (P, "The politest dance! I want to dance with the Moon one day."),
 ]),
 ("Daytime moon", [
   (B, "Quick question: have you ever seen the Moon in the daytime?"),
   (P, "In the daytime? No! The Moon is a night thing! The Sun is the day thing!"),
   (B, "Look up tomorrow morning, Pip. The Moon is often up there in the daytime too."),
   (P, "Really? The Moon does day shifts as well?"),
   (B, "Really. The Moon is up in the sky about half the day and half the night. It just hides in the bright blue sky sometimes."),
   (P, "So the Moon works day and night, and the Sun gets all the credit?"),
   (B, "The Moon does not mind. It shines quietly, day or night."),
   (P, "I am going to wave at the daytime Moon tomorrow. It deserves a wave."),
 ]),
 ("The Moon illusion", [
   (B, "One more trick: the Moon looks HUGE when it is near the horizon, near the trees and houses."),
   (P, "Yes! I have seen a giant Moon! It was as big as a house!"),
   (B, "And when it climbs high in the sky, it looks small again. But guess what?"),
   (P, "What? Tell me! Tell me!"),
   (B, "It is the same size the whole time. Your brain is playing a trick on you."),
   (P, "My brain is tricking me again? My brain needs to stop tricking me."),
   (B, "Near the horizon, your brain compares the Moon with trees and houses, and thinks it must be giant. High in the sky, there is nothing to compare it with."),
   (P, "So the Moon is not growing. My brain is just bad at guessing sizes."),
   (B, "Scientists call it the Moon illusion. You can test it: hold your thumb up next to the Moon. Same thumb, same Moon, every time."),
   (P, "I am testing it tonight. Thumb versus Moon. Thumb wins, probably.", "laugh"),
 ]),
 ("The Moon is grey", [
   (B, "Want to know a secret? The Moon is not white at all. It is dark grey."),
   (P, "Dark grey? But it shines so bright! It looks like a light bulb!"),
   (B, "Its rock is about as dark as old asphalt, the stuff roads are made of. It only looks bright because the Sun is SO bright, and the sky behind it is black."),
   (P, "So the Moon is a dark grey rock pretending to be a lamp?"),
   (B, "Exactly. A dark grey rock, lit up by the brightest lamp in the sky."),
   (P, "The Moon is the best pretender in the solar system."),
 ]),
 ("Stories in the Moon", [
   (B, "People all over the world look at the same Moon and see different stories in it."),
   (P, "Different stories? Like what?"),
   (B, "In Europe, people see the Man in the Moon. In China and Japan, people see a rabbit, pounding rice cakes."),
   (P, "A rabbit! I see the rabbit now! It has long ears!"),
   (B, "Same Moon, same grey patches, different stories. The Moon belongs to everybody's imagination."),
   (P, "I am going to tell the rabbit story tonight. The Moon rabbit is my new favorite animal."),
   (B, "Then let's dance like the Moon rising over the houses!"),
 ]),
]),
("Act 4 — Moon Numbers and Moon Dances", [
 ("How far away", [
   (B, "Time for Moon numbers, Pip. How far away do you think the Moon is?"),
   (P, "Far? Very far? A hundred kilometers?"),
   (B, "Three hundred and eighty-four thousand kilometers away."),
   (P, "That is... a lot of kilometers. My legs hurt just thinking about it."),
   (B, "If you drove a car to the Moon at motorway speed, it would take you about six months, driving day and night."),
   (P, "Six months of driving! I would need so many snacks.", "laugh"),
   (B, "And the Moon is slowly moving away from us, about four centimeters every year."),
   (P, "Four centimeters? That is about this much? The Moon is sneaking away, very, very slowly!"),
   (B, "Very slowly. It will take millions of years to notice."),
 ]),
 ("How big", [
   (B, "How big is the Moon, Pip? Compared to the Earth?"),
   (P, "Small? Like a football next to a house?"),
   (B, "About one quarter as wide as the Earth. If the Earth were a basketball, the Moon would be a tennis ball."),
   (P, "A tennis ball next to a basketball! That is bigger than I thought!"),
   (B, "And you could fit about fifty Moons inside the Earth, if the Earth were hollow like a chocolate egg."),
   (P, "Fifty Moons inside one Earth! The Earth is a very big egg."),
 ]),
 ("How the Moon was born", [
   (B, "Do you know how the Moon was born, Pip? It is a wild story."),
   (P, "Born? The Moon had a birthday? With cake?"),
   (B, "A very, very long time ago, about four and a half billion years ago, a giant rock the size of Mars crashed into the young Earth!"),
   (P, "Crashed?! That must have been the biggest crash ever!"),
   (B, "It was! Bits of rock flew out into space, and over time those bits stuck together and became the Moon!"),
   (P, "So the Moon is made of Earth bits? The Moon is Earth's little brother?"),
   (B, "Exactly! The Moon is made from the Earth itself. It is family."),
   (P, "Earth's little brother, flying around it forever. That is the sweetest story."),
 ]),
 ("Footprints", [
   (B, "Do you know what is still up there on the Moon, from more than fifty years ago?"),
   (P, "Cheese? Is there cheese on the Moon?"),
   (B, "No cheese. Footprints! The footprints of the astronauts who walked on the Moon."),
   (P, "Footprints? Still there? After fifty years? It rains here every week!"),
   (B, "There is no rain on the Moon, Pip. No wind, no weather. Nothing to wash the footprints away."),
   (P, "So the footprints will stay there for... a million years?"),
   (B, "Maybe a million years. The Moon keeps everything, like a giant memory box."),
   (P, "I want to leave a footprint on the Moon one day. A small, round, Pip-sized footprint."),
 ]),
 ("The Moon rises later", [
   (B, "One more Moon secret: the Moon rises about fifty minutes later every day."),
   (P, "Later every day? The Moon is always late?"),
   (B, "It is not late, it is just on a slow schedule. Each night it pops up a little later than the night before."),
   (P, "So if the Moon rose at seven tonight, tomorrow it rises at almost eight?"),
   (B, "Exactly. That is why sometimes you see the Moon at dinner, and sometimes at bedtime, and sometimes in the morning."),
   (P, "The Moon has a strange timetable. I would lose my job if I had that timetable."),
 ]),
 ("The Moon and the sea", [
   (B, "Did you know the Moon moves the sea, Pip?"),
   (P, "The Moon moves the sea? The sea is enormous! The Moon is in the sky!"),
   (B, "The Moon's gravity pulls on the Earth's oceans. When the Moon passes overhead, the water bulges up toward it. That is high tide."),
   (P, "So the sea rises to say hello to the Moon?"),
   (B, "Twice a day! The sea says hello to the Moon, and then says goodbye, and then says hello again."),
   (P, "The Moon is the boss of the sea! I am never swimming without checking the Moon first."),
 ]),
 ("Can you hear the Moon?", [
   (B, "One last strange fact for this act: there is no sound on the Moon."),
   (P, "No sound? But I shout very loudly! Everyone hears me!"),
   (B, "On the Moon, nobody would hear you. Sound needs air to travel, and the Moon has almost no air."),
   (P, "So if I shouted on the Moon, my own shout would not even reach my own ears?"),
   (B, "Not through the air. Astronauts talk to each other by radio, inside their helmets."),
   (P, "A silent Moon! But the Moon still has moonquakes! It shakes without making a sound!"),
   (B, "Exactly. The Moon shakes, the Moon is silent, and the Moon is still moving away, four centimeters a year."),
   (P, "The Moon is the quietest, sneakiest rock in the sky. I love it."),
   (B, "Then let's dance like an astronaut bouncing on the Moon!"),
 ]),
]),
("Act 5 — The Moon Calendar and Goodbye", [
 ("The Moon calendar", [
   (B, "People have used the Moon to count time for thousands of years, Pip."),
   (P, "Count time? With the Moon? How?"),
   (B, "One full trip of the Moon, new moon to new moon, is about twenty-nine and a half days. That is where the idea of a month comes from!"),
   (P, "Month... Moon-th! The words sound the same!"),
   (B, "They do! Month comes from Moon. Our calendar is a Moon calendar in disguise."),
   (P, "So every month, I am really counting Moons? I count a Moon every month and I never knew!"),
   (B, "Farmers used the Moon to know when to plant. Sailors used it to know the tides. The Moon is the oldest clock in the sky."),
   (P, "The oldest clock! And it never needs batteries!"),
 ]),
 ("The Moon helps the Earth", [
   (B, "And the Moon does one more job, Pip. It keeps the Earth steady."),
   (P, "Steady? The Earth wobbles?"),
   (B, "The Earth spins like a top, and tops wobble. The Moon's gravity holds our tilt steady, so our seasons stay regular, year after year."),
   (P, "So without the Moon, summer could turn into winter by accident?"),
   (B, "Over millions of years, yes! The Moon is like a big, friendly hand holding the Earth straight."),
   (P, "Thank you, Moon! You hold us straight, you move the sea, and you light up the night!"),
 ]),
 ("What if there was no Moon?", [
   (B, "Now imagine, Pip, what if there was no Moon at all?"),
   (P, "No Moon? No moonlight, no moon dances, no Moon rabbit?"),
   (B, "No Moon, no big tides. The sea would barely rise and fall. And the nights would be much, much darker."),
   (P, "Darker nights? I would need a flashlight just to find my snacks!"),
   (B, "And without the Moon holding us steady, the Earth's tilt would wobble, and the seasons would go wild over millions of years."),
   (P, "So the Moon is not just pretty. The Moon is important!"),
   (B, "Very important. The Moon lights our nights, moves our seas, steadies our seasons, and counts our months."),
   (P, "Best rock in the sky. I am giving the Moon a gold star."),
 ]),
 ("An eclipse", [
   (B, "And sometimes, Pip, the Moon does something extra special. An eclipse."),
   (P, "An eclipse? Is that when the Moon eats the Sun?"),
   (B, "Almost! A solar eclipse is when the Moon passes right in front of the Sun and blocks its light."),
   (P, "The Moon blocks the Sun? The little Moon blocks the big Sun?"),
   (B, "The Sun is much bigger, but it is also much further away, so from here they look the same size in the sky. The Moon fits over the Sun like a lid!"),
   (P, "Like a lid on a pot! The Moon puts a lid on the Sun!"),
   (B, "For a few minutes, day turns to night, and you can see the Sun's crown of light around the dark Moon."),
   (P, "I want to see that one day. But I must wear special glasses, right?"),
   (B, "Yes! Never look at the Sun without eclipse glasses. That is the most important rule of eclipse watching."),
   (P, "Rule number one: special glasses. Rule number two: bring snacks."),
 ]),
 ("Moon colors", [
   (B, "Have you ever seen an orange Moon, Pip? Big and orange, near the horizon?"),
   (P, "Yes! An orange Moon! I thought the Moon was on fire!"),
   (B, "It is not on fire. Near the horizon, moonlight travels through more air, and the air scatters the blue light away. What is left looks orange, or even red."),
   (P, "So the air steals the blue and leaves the orange? The air is a thief!"),
   (B, "A beautiful thief. And have you heard of a blue moon?"),
   (P, "A blue moon? The Moon turns blue?"),
   (B, "Almost never! Once in a blue moon means almost never. It is when two full moons happen in one month."),
   (P, "Two full moons in one month! The Moon is showing off!"),
 ]),
 ("Stars and the Moon", [
   (B, "Quick stargazing tip, Pip: the best nights to see stars are near the new moon."),
   (P, "Why? Are the stars shy when the Moon is out?"),
   (B, "The full moon is so bright it washes out the faint stars, like a lamp left on in the room."),
   (P, "So when the Moon is hiding, the stars come out to play!"),
   (B, "Exactly. Dark sky, bright stars. The new moon is the stargazer's best friend."),
   (P, "I am going stargazing at the next new moon. I am bringing a blanket and a telescope. And snacks."),
 ]),
 ("Going back to the Moon", [
   (B, "Guess what, Pip? Astronauts are getting ready to go back to the Moon."),
   (P, "Back to the Moon?! After fifty years?!"),
   (B, "Yes! This time they want to stay longer, build a little base, and practice living there."),
   (P, "Living on the Moon?! With no air and no sound and footprints that last a million years?"),
   (B, "And one day, the Moon could be a stepping stone to Mars. First the Moon, then Mars!"),
   (P, "First the Moon, then Mars! Maybe one day I will wave at an astronaut from my garden."),
   (B, "Maybe one day you will BE the astronaut, Pip."),
   (P, "Astronaut Pip! I like the sound of that! Even if nobody can hear me shout up there."),
 ]),
 ("Recap", [
   (B, "Let's recap, Pip. What did we learn today?"),
   (P, "The Moon never changes shape! It only looks different!"),
   (B, "And why does it look different?"),
   (P, "Because the Sun lights up one side, and as the Moon goes around us, we see more or less of the shiny side!"),
   (B, "The phases!"),
   (P, "New moon, crescent, quarter, gibbous, full! Then back again! Twenty-nine and a half days!"),
   (B, "And the Moon always shows us the same face."),
   (P, "The politest dance partner in the solar system!"),
   (B, "And sometimes we see it in the daytime."),
   (P, "And it looks giant near the trees, but that is my brain tricking me."),
   (B, "And people have counted months by the Moon for thousands of years."),
   (P, "Month comes from Moon! I am a Moon expert now!", "laugh"),
 ]),
 ("Goodbye", [
   (B, "So tonight, Pip, when you look up at the Moon..."),
   (P, "I will say hello to it, and I will know exactly which phase it is!"),
   (B, "And if someone says the Moon is shrinking..."),
   (P, "I will say: no, it is not shrinking, it is just showing us a different shiny bit!"),
   (B, "You are a Moon expert, Pip."),
   (P, "And you are a great teacher, Bobo. Even if you are too tall."),
   (B, "And you are a great student, Pip. Even if you are too round."),
   (P, "Hey! Round is a great shape. The Moon is round too!"),
   (B, "Ha! Then round is the best shape of all. Let's dance under the Moon, Pip!"),
   (P, "One last dance! For the Moon!"),
 ]),
]),
]

# ---------------------------------------------------------------------------
# Builder
# ---------------------------------------------------------------------------
HEAD = 0.30        # silence before the first line
GAP = 0.30         # gap between lines
DANCE_LEN = 10.0   # dance window after each act
DANCE_GAP = 0.40   # gap between the last line of an act and the dance
TAIL = 0.50        # tail after the final dance


def flat_lines():
    """Flatten acts into (act_idx, beat_idx, beat_title, who, text, expr).
    beat is a GLOBAL counter (unique across acts) so the shot planner can
    detect beat changes anywhere in the episode."""
    out = []
    beat_no = 0
    for ai, (act_title, beats) in enumerate(ACTS):
        for bi, (beat_title, lines) in enumerate(beats):
            for (who, text, *rest) in lines:
                out.append({
                    "act": ai, "beat": beat_no, "beat_title": beat_title,
                    "who": who, "text": text,
                    "expr": rest[0] if rest else None,
                })
            beat_no += 1
    return out


def tts_all(lines):
    """Synthesize every line with the tts CLI (parallel, 4 workers). Returns missing list."""
    import concurrent.futures
    os.makedirs(VOICE_DIR, exist_ok=True)

    def one(idx_line):
        idx, ln = idx_line
        fn = f"{ln['who']}_{idx:03d}.mp3"
        path = os.path.join(VOICE_DIR, fn)
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            return (idx, fn, "cached")
        voice = BOBO if ln["who"] == B else PIP
        r = subprocess.run(
            ["/opt/hatch/bin/tts", "--text", ln["text"], "--voice", voice,
             "--speed", SPEED, "--language", "en", "--format", "mp3",
             "--output", path],
            capture_output=True, text=True, timeout=180)
        if r.returncode != 0 or not os.path.exists(path):
            return (idx, fn, f"FAILED: {r.stderr.strip()[-200:]}")
        return (idx, fn, "ok")

    missing = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for idx, fn, st in ex.map(one, list(enumerate(lines))):
            if st.startswith("FAILED"):
                missing.append((idx, fn, st))
                print(f"  !! line {idx} {fn}: {st}")
    print(f"TTS done: {len(lines) - len(missing)}/{len(lines)} ok")
    return missing


def measure(lines):
    """ffprobe each mp3; returns {idx: duration_s}."""
    durs = {}
    for idx, ln in enumerate(lines):
        fn = f"{ln['who']}_{idx:03d}.mp3"
        path = os.path.join(VOICE_DIR, fn)
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                            "format=duration", "-of", "csv=p=0", path],
                           capture_output=True, text=True, check=True)
        durs[idx] = float(r.stdout.strip())
    return durs


def layout(lines, durs):
    """Lay out lines + dance windows. Returns (timeline_lines, dances, total_s)."""
    tl = []
    t = HEAD
    dances = []
    n_acts = len(ACTS)
    for idx, ln in enumerate(lines):
        start = t
        end = start + durs[idx]
        tl.append({**ln, "file": f"{ln['who']}_{idx:03d}.mp3",
                   "start": round(start, 3), "end": round(end, 3)})
        t = end + GAP
        # end of an act? (next line belongs to a later act, or this is the last line)
        next_act = lines[idx + 1]["act"] if idx + 1 < len(lines) else None
        if next_act is None or next_act != ln["act"]:
            d0 = round(t - GAP + DANCE_GAP, 3)  # dance starts just after the line
            d1 = round(d0 + DANCE_LEN, 3)
            dances.append([d0, d1])
            t = d1 + GAP
    total = round(dances[-1][1] + TAIL, 3)
    return tl, dances, total


def emit_ts(tl, dances, total):
    """Write the TS episode data consumed by the Remotion render."""
    out_dir = os.path.join(HERE, "..", "src", "videos", "twofriends", "episodes")
    os.makedirs(out_dir, exist_ok=True)
    lines_ts = ",\n".join(
        '  { start: %s, end: %s, who: "%s", beat: %s, text: %s%s }' % (
            l["start"], l["end"], l["who"], l["beat"], json.dumps(l["text"]),
            (', expr: "%s"' % l["expr"]) if l["expr"] else "")
        for l in tl)
    dances_ts = ",\n".join(f"  [{d[0]}, {d[1]}]" for d in dances)
    ts = f"""// Episode 1 — "Why Does the Moon Change Shape?" (Bobo + Pip).
// GENERATED by ep1/build_ep1.py from measured TTS durations (speed 110).
// Do not hand-edit: re-run the builder after any script change.
// {len(tl)} lines, {len(dances)} dance windows, total {total}s ({total // 60:.0f}m {total % 60:05.2f}s).
import type {{ EpisodeLine }} from "../episode";

export const EP1_ID = "ep1";
export const EP1_TITLE = "Why Does the Moon Change Shape?";
export const EP1_TOTAL_S = {total};

export const EP1_LINES: EpisodeLine[] = [
{lines_ts}
];

export const EP1_DANCES: [number, number][] = [
{dances_ts}
];
"""
    path = os.path.join(out_dir, "ep1.ts")
    with open(path, "w") as fh:
        fh.write(ts)
    print(f"wrote {path}")
    return path


def main():
    lines = flat_lines()
    words = sum(len(l["text"].split()) for l in lines)
    print(f"script: {len(lines)} lines, {words} words, {len(ACTS)} acts")
    step = sys.argv[1] if len(sys.argv) > 1 else "all"
    if step in ("all", "tts"):
        missing = tts_all(lines)
        if missing:
            print(f"WARNING: {len(missing)} lines failed TTS; re-run to retry (cached lines are skipped)")
            if step == "tts":
                return
    durs = measure(lines)
    tl, dances, total = layout(lines, durs)
    print(f"timeline: total {total}s = {total / 60:.2f} min; "
          f"segments(30s): {int(-(-total // 30))}; dances at {[d[0] for d in dances]}")
    with open(os.path.join(HERE, "timeline.json"), "w") as fh:
        json.dump({"lines": tl, "dances": dances, "total_s": total,
                   "title": "Why Does the Moon Change Shape?"}, fh, indent=2)
    emit_ts(tl, dances, total)
    # episodes.json at the repo root: the manifest the GitHub workflows read
    # (segment count + total frames; the last segment is shorter than 30s).
    import math
    manifest_path = os.path.join(HERE, "..", "episodes.json")
    manifest = {}
    if os.path.exists(manifest_path):
        manifest = json.load(open(manifest_path))
    manifest["ep1"] = {
        "title": "Why Does the Moon Change Shape?",
        "total_s": total,
        "total_frames": math.ceil(total * 30),
        "segments": math.ceil(total / 30),
        "dances": dances,
    }
    with open(manifest_path, "w") as fh:
        json.dump(manifest, fh, indent=2)
    print(f"episodes.json written: {manifest['ep1']}")
    with open(os.path.join(HERE, "audio", "mix_inputs.json"), "w") as fh:
        json.dump({"lines": [{"file": l["file"], "start": l["start"]} for l in tl],
                   "dances": dances, "total_s": total}, fh, indent=2)
    print("timeline.json + ep1.ts + mix_inputs.json written")


if __name__ == "__main__":
    main()
