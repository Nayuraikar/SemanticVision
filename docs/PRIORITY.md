# Live priority (frozen before the first run; hand-set, not fitted, not evaluated)

## Formula
    P = clamp( max( F , A x (0.5 + 0.5*T) x (0.75 + 0.25*S) x (0.75 + 0.25*V) ) , 0 , 1 )

## A: activity relevance (main term), from the manifest
Each activity lists `primary` and `secondary` matchers (name keywords, class noun words, role; a matcher may exclude words).
primary match 1.0; else secondary match 0.6; else 0.05.
Free explore: 0.5 for every object that has a role (any of the 7 roles, i.e. not `neutral`), else 0.05.
Uploaded scenes: primary = roles with library weight >= 0.9, secondary = roles with weight >= 0.5.

## T: time to contact
Approaching by its own motion with a time to contact `ttc` seconds: 0.5 + 0.5 / (1 + ttc/3).
Stationary, receding or unknown: 0.5. The viewer's own walking is not counted.

## S: recent state change
Seen change of lamp or material state `age` seconds ago: 0.5 + 0.5 x exp(-age/3). None seen: 0.5.

## V: CVD risk
Of the pairs an object forms that typical vision tells apart (CIEDE2000 >= 10 on modelled lit colours), the share the
observer's Machado simulation brings below 10. No observer, or no such pair: unknown, 0.5.

## Lamp state (normal / warning / critical)
Only objects with role `status_indicator`. In this order:
1. A state set explicitly by the simulation (E stepping a lamp): that state.
2. A label state word: `critical`, `fault`, `damaged`, `collided` -> critical; `warning`, `warn` -> warning.
3. A fault-reporting lamp (words match annunciator|alarm|fault|warning|emergency) that is emitting right now:
   red -> critical, amber -> warning, otherwise normal.
4. Any other lamp: normal. Its red or amber is its ordinary working (traffic and brake lights, lane beacons).
Paint (albedo) is never evidence. Emission below core's "lit" cut is not emitting.

## F: safety floor (highest applicable)
critical state 0.8. warning state: 0.6. Red-lit hazard (role `hazard` and emitting red now): 0.6.
Approaching mover (moving by its own motion, approaching) with ttc < 4 s: 0.6. Otherwise 0.
A stationary object never gets the mover floor. CVD risk is not part of F and cannot lower it.

## Ranking and ties
By P (compared to 6 decimals), then smaller distance to the player, then larger screen size (projected box share of the
view, 0 if not in view), then higher V, then id (ascending).

## Solver tags
Derived from the displayed ranking only: its first 12 rows, in order. A row is tagged only if P >= 0.1.
role `hazard` or `agent` -> `hazard`; role `status_indicator` -> `signal`; role `wayfinding`, `interactive` or
`surface_path` -> `info`; any other role -> `info` if A >= 0.6, else no tag. Free explore uses the same rule.

## Headless overlap test (A5)
Supermarket, road, industrial and airport stand-ins; labels from the name tier and cue rules (no vision model);
observer typed protan 1.0 (Machado); spawn camera, 16:9; sampled at simulation time 2, 6 and 10 s in 0.1 s steps.
At each time, for each offered activity: top 8. A scene passes at a time if at least one pair of offered activities
shares at most 4 of 8. Keyword assertions (on id and class words, top 3 all match):
supermarket Checkout: checkout|lane|beacon|scanner|payment|till; Find a product: sign|category|aisle;
Shop for items: pack|produce|frozen|item|product|cereal|pasta|fruit.
"First" (top 1 matches): industrial Operate equipment: control|console|switch|button|lever|valve|handle, not indicator|lamp;
road Drive: signal|sig|car|veh|vehicle; road Walk along the pavement: sign|board|cone|barrier|obstacle|bollard.
