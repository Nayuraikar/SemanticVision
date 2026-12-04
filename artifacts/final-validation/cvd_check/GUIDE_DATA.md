# Compact per-type tables (scene `test`, scope Whole scene). Columns: dE A / B / C / D-pair; `outcome` = app outcome (cue = cue-assisted). Source: derived.json <- raw/*.json

## deutan

| sev | mode | pair | dE A | dE B | dE C | outcome (app) | objects recoloured (D!=A) | max D-A dE00 | max hue shift Oklab |
|---|---|---|---|---|---|---|---|---|---|
| 0 | shipped | all | - | - | - | none (No correction needed) | 0 | 0.00 | 0.0 |
| 0 | measurement | all | - | - | - | none (No correction needed) | 0 | 0.00 | 0.0 |
| 0.3 | shipped | lamp_red/lamp_green | 84.7 | 52.1 | 52.3 | clear/clear | lamp_green | 6.5 | 8.1 |
| 0.3 | shipped | sign_orange/lamp_green | 41.7 | 25.9 | 28.1 | colour/unchecked | lamp_green | 6.5 | 8.1 |
| 0.3 | shipped | sign_orange/lamp_red | 35.1 | 24.6 | 24.6 | cue/cue | lamp_green | 6.5 | 8.1 |
| 0.3 | shipped | car_blue/wall_grey | 29.8 | 29.9 | 29.9 | clear/clear | lamp_green | 6.5 | 8.1 |
| 0.3 | shipped | lamp_green/wall_grey | 34.5 | 31.8 | 29.1 | clear/clear | lamp_green | 6.5 | 8.1 |
| 0.3 | measurement | lamp_red/lamp_green | 85.5 | 52.6 | 54.1 | clear/clear | lamp_red,lamp_green,wall_grey | 6.6 | 7.7 |
| 0.3 | measurement | sign_orange/lamp_green | 43.8 | 28.6 | 30.3 | colour/unchecked | lamp_red,lamp_green,wall_grey | 6.6 | 7.7 |
| 0.3 | measurement | sign_orange/lamp_red | 32.6 | 22.1 | 22.3 | cue/cue | lamp_red,lamp_green,wall_grey | 6.6 | 7.7 |
| 0.3 | measurement | car_blue/wall_grey | 30.4 | 30.7 | 28.6 | clear/clear | lamp_red,lamp_green,wall_grey | 6.6 | 7.7 |
| 0.3 | measurement | lamp_green/wall_grey | 37.0 | 33.5 | 33.4 | clear/clear | lamp_red,lamp_green,wall_grey | 6.6 | 7.7 |
| 0.5 | shipped | lamp_red/lamp_green | 84.7 | 36.0 | 37.3 | clear/clear | lamp_red,sign_orange | 16.0 | 7.2 |
| 0.5 | shipped | sign_orange/lamp_green | 41.7 | 18.5 | 29.1 | colour/unchecked | lamp_red,sign_orange | 16.0 | 7.2 |
| 0.5 | shipped | sign_orange/lamp_red | 35.1 | 17.4 | 15.8 | cue/cue | lamp_red,sign_orange | 16.0 | 7.2 |
| 0.5 | shipped | car_blue/wall_grey | 29.8 | 30.1 | 30.1 | clear/clear | lamp_red,sign_orange | 16.0 | 7.2 |
| 0.5 | shipped | lamp_green/wall_grey | 34.5 | 30.7 | 30.7 | clear/clear | lamp_red,sign_orange | 16.0 | 7.2 |
| 0.5 | measurement | lamp_red/lamp_green | 85.5 | 36.5 | 36.5 | clear/clear | sign_orange | 15.5 | 0.2 |
| 0.5 | measurement | sign_orange/lamp_green | 43.8 | 21.9 | 34.5 | colour/unchecked | sign_orange | 15.5 | 0.2 |
| 0.5 | measurement | sign_orange/lamp_red | 32.6 | 14.8 | 17.1 | cue/cue | sign_orange | 15.5 | 0.2 |
| 0.5 | measurement | car_blue/wall_grey | 30.4 | 31.0 | 31.0 | clear/clear | sign_orange | 15.5 | 0.2 |
| 0.5 | measurement | lamp_green/wall_grey | 37.0 | 32.2 | 32.2 | clear/clear | sign_orange | 15.5 | 0.2 |
| 0.7 | shipped | lamp_red/lamp_green | 84.7 | 24.7 | 24.7 | cue/cue | sign_orange | 24.6 | 0.6 |
| 0.7 | shipped | sign_orange/lamp_green | 41.7 | 13.3 | 35.4 | colour/unchecked | sign_orange | 24.6 | 0.6 |
| 0.7 | shipped | sign_orange/lamp_red | 35.1 | 11.6 | 17.5 | cue/cue | sign_orange | 24.6 | 0.6 |
| 0.7 | shipped | car_blue/wall_grey | 29.8 | 30.3 | 30.3 | clear/clear | sign_orange | 24.6 | 0.6 |
| 0.7 | shipped | lamp_green/wall_grey | 34.5 | 30.0 | 30.0 | clear/clear | sign_orange | 24.6 | 0.6 |
| 0.7 | measurement | lamp_red/lamp_green | 85.5 | 25.2 | 25.2 | clear/clear | sign_orange | 24.8 | 0.4 |
| 0.7 | measurement | sign_orange/lamp_green | 43.8 | 17.6 | 40.3 | colour/unchecked | sign_orange | 24.8 | 0.4 |
| 0.7 | measurement | sign_orange/lamp_red | 32.6 | 8.5 | 21.5 | cue/cue | sign_orange | 24.8 | 0.4 |
| 0.7 | measurement | car_blue/wall_grey | 30.4 | 31.2 | 31.2 | clear/clear | sign_orange | 24.8 | 0.4 |
| 0.7 | measurement | lamp_green/wall_grey | 37.0 | 31.4 | 31.4 | clear/clear | sign_orange | 24.8 | 0.4 |
| 1.0 | shipped | lamp_red/lamp_green | 84.7 | 17.4 | 12.5 | cue/cue | lamp_red,sign_orange | 21.9 | 3.9 |
| 1.0 | shipped | sign_orange/lamp_green | 41.7 | 9.8 | 31.0 | colour/robust | lamp_red,sign_orange | 21.9 | 3.9 |
| 1.0 | shipped | sign_orange/lamp_red | 35.1 | 7.8 | 26.2 | cue/cue | lamp_red,sign_orange | 21.9 | 3.9 |
| 1.0 | shipped | car_blue/wall_grey | 29.8 | 30.6 | 30.6 | clear/clear | lamp_red,sign_orange | 21.9 | 3.9 |
| 1.0 | shipped | lamp_green/wall_grey | 34.5 | 29.0 | 29.0 | clear/clear | lamp_red,sign_orange | 21.9 | 3.9 |
| 1.0 | measurement | lamp_red/lamp_green | 85.5 | 17.9 | 26.5 | colour/robust | lamp_green,sign_orange | 26.2 | 3.1 |
| 1.0 | measurement | sign_orange/lamp_green | 43.8 | 14.8 | 45.3 | colour/robust | lamp_green,sign_orange | 26.2 | 3.1 |
| 1.0 | measurement | sign_orange/lamp_red | 32.6 | 3.3 | 22.9 | cue/cue | lamp_green,sign_orange | 26.2 | 3.1 |
| 1.0 | measurement | car_blue/wall_grey | 30.4 | 31.7 | 31.7 | clear/clear | lamp_green,sign_orange | 26.2 | 3.1 |
| 1.0 | measurement | lamp_green/wall_grey | 37.0 | 30.6 | 25.9 | clear/clear | lamp_green,sign_orange | 26.2 | 3.1 |

## protan

| sev | mode | pair | dE A | dE B | dE C | outcome (app) | objects recoloured (D!=A) | max D-A dE00 | max hue shift Oklab |
|---|---|---|---|---|---|---|---|---|---|
| 0 | shipped | all | - | - | - | none (No correction needed) | 0 | 0.00 | 0.0 |
| 0 | measurement | all | - | - | - | none (No correction needed) | 0 | 0.00 | 0.0 |
| 0.3 | shipped | lamp_red/lamp_green | 84.7 | 59.8 | 59.8 | clear/clear | none | 0.0 | 0.0 |
| 0.3 | shipped | sign_orange/lamp_green | 41.7 | 27.3 | 27.3 | clear/clear | none | 0.0 | 0.0 |
| 0.3 | shipped | sign_orange/lamp_red | 35.1 | 30.3 | 30.3 | clear/clear | none | 0.0 | 0.0 |
| 0.3 | shipped | car_blue/wall_grey | 29.8 | 29.0 | 29.0 | clear/clear | none | 0.0 | 0.0 |
| 0.3 | shipped | lamp_green/wall_grey | 34.5 | 32.9 | 32.9 | clear/clear | none | 0.0 | 0.0 |
| 0.3 | measurement | lamp_red/lamp_green | 85.5 | 60.5 | 60.5 | clear/clear | wall_grey | 3.6 | 0.0 |
| 0.3 | measurement | sign_orange/lamp_green | 43.8 | 30.4 | 30.4 | clear/clear | wall_grey | 3.6 | 0.0 |
| 0.3 | measurement | sign_orange/lamp_red | 32.6 | 27.7 | 27.7 | clear/clear | wall_grey | 3.6 | 0.0 |
| 0.3 | measurement | car_blue/wall_grey | 30.4 | 29.7 | 31.8 | clear/clear | wall_grey | 3.6 | 0.0 |
| 0.3 | measurement | lamp_green/wall_grey | 37.0 | 34.8 | 33.0 | clear/clear | wall_grey | 3.6 | 0.0 |
| 0.5 | shipped | lamp_red/lamp_green | 84.7 | 47.9 | 47.9 | clear/clear | sign_orange | 10.8 | 0.2 |
| 0.5 | shipped | sign_orange/lamp_green | 41.7 | 21.2 | 29.8 | colour/unchecked | sign_orange | 10.8 | 0.2 |
| 0.5 | shipped | sign_orange/lamp_red | 35.1 | 26.5 | 22.5 | clear/clear | sign_orange | 10.8 | 0.2 |
| 0.5 | shipped | car_blue/wall_grey | 29.8 | 28.5 | 28.5 | clear/clear | sign_orange | 10.8 | 0.2 |
| 0.5 | shipped | lamp_green/wall_grey | 34.5 | 32.7 | 32.7 | clear/clear | sign_orange | 10.8 | 0.2 |
| 0.5 | measurement | lamp_red/lamp_green | 85.5 | 48.7 | 50.3 | clear/clear | lamp_red,sign_orange | 10.9 | 2.0 |
| 0.5 | measurement | sign_orange/lamp_green | 43.8 | 25.2 | 34.3 | colour/unchecked | lamp_red,sign_orange | 10.9 | 2.0 |
| 0.5 | measurement | sign_orange/lamp_red | 32.6 | 23.5 | 20.2 | cue/cue | lamp_red,sign_orange | 10.9 | 2.0 |
| 0.5 | measurement | car_blue/wall_grey | 30.4 | 29.3 | 29.3 | clear/clear | lamp_red,sign_orange | 10.9 | 2.0 |
| 0.5 | measurement | lamp_green/wall_grey | 37.0 | 34.4 | 34.4 | clear/clear | lamp_red,sign_orange | 10.9 | 2.0 |
| 0.7 | shipped | lamp_red/lamp_green | 84.7 | 40.0 | 40.0 | clear/clear | sign_orange | 17.6 | 24.0 |
| 0.7 | shipped | sign_orange/lamp_green | 41.7 | 18.0 | 28.0 | colour/unchecked | sign_orange | 17.6 | 24.0 |
| 0.7 | shipped | sign_orange/lamp_red | 35.1 | 22.7 | 19.8 | cue/cue | sign_orange | 17.6 | 24.0 |
| 0.7 | shipped | car_blue/wall_grey | 29.8 | 28.1 | 28.1 | clear/clear | sign_orange | 17.6 | 24.0 |
| 0.7 | shipped | lamp_green/wall_grey | 34.5 | 33.0 | 33.0 | clear/clear | sign_orange | 17.6 | 24.0 |
| 0.7 | measurement | lamp_red/lamp_green | 85.5 | 41.0 | 55.6 | clear/clear | lamp_red,sign_orange | 15.1 | 16.7 |
| 0.7 | measurement | sign_orange/lamp_green | 43.8 | 22.9 | 35.2 | colour/unchecked | lamp_red,sign_orange | 15.1 | 16.7 |
| 0.7 | measurement | sign_orange/lamp_red | 32.6 | 19.2 | 33.8 | colour/unchecked | lamp_red,sign_orange | 15.1 | 16.7 |
| 0.7 | measurement | car_blue/wall_grey | 30.4 | 28.9 | 28.9 | clear/clear | lamp_red,sign_orange | 15.1 | 16.7 |
| 0.7 | measurement | lamp_green/wall_grey | 37.0 | 34.6 | 34.6 | clear/clear | lamp_red,sign_orange | 15.1 | 16.7 |
| 1.0 | shipped | lamp_red/lamp_green | 84.7 | 37.8 | 37.8 | clear/clear | sign_orange | 17.7 | 24.3 |
| 1.0 | shipped | sign_orange/lamp_green | 41.7 | 17.5 | 28.5 | colour/robust | sign_orange | 17.7 | 24.3 |
| 1.0 | shipped | sign_orange/lamp_red | 35.1 | 21.2 | 18.9 | cue/cue | sign_orange | 17.7 | 24.3 |
| 1.0 | shipped | car_blue/wall_grey | 29.8 | 27.6 | 27.6 | clear/clear | sign_orange | 17.7 | 24.3 |
| 1.0 | shipped | lamp_green/wall_grey | 34.5 | 33.2 | 33.2 | clear/clear | sign_orange | 17.7 | 24.3 |
| 1.0 | measurement | lamp_red/lamp_green | 85.5 | 39.0 | 46.5 | clear/clear | lamp_red,lamp_green,sign_orange | 23.7 | 5.4 |
| 1.0 | measurement | sign_orange/lamp_green | 43.8 | 22.9 | 37.3 | colour/robust | lamp_red,lamp_green,sign_orange | 23.7 | 5.4 |
| 1.0 | measurement | sign_orange/lamp_red | 32.6 | 17.1 | 11.3 | cue/cue | lamp_red,lamp_green,sign_orange | 23.7 | 5.4 |
| 1.0 | measurement | car_blue/wall_grey | 30.4 | 28.4 | 28.4 | clear/clear | lamp_red,lamp_green,sign_orange | 23.7 | 5.4 |
| 1.0 | measurement | lamp_green/wall_grey | 37.0 | 35.2 | 26.2 | clear/clear | lamp_red,lamp_green,sign_orange | 23.7 | 5.4 |

## tritan

| sev | mode | pair | dE A | dE B | dE C | outcome (app) | objects recoloured (D!=A) | max D-A dE00 | max hue shift Oklab |
|---|---|---|---|---|---|---|---|---|---|
| 0 | shipped | all | - | - | - | none (No correction needed) | 0 | 0.00 | 0.0 |
| 0 | measurement | all | - | - | - | none (No correction needed) | 0 | 0.00 | 0.0 |
| 0.3 | shipped | lamp_red/lamp_green | 84.7 | 77.2 | 77.2 | clear/clear | wall_grey | 9.2 | 0.0 |
| 0.3 | shipped | sign_orange/lamp_green | 41.7 | 40.1 | 40.1 | clear/clear | wall_grey | 9.2 | 0.0 |
| 0.3 | shipped | sign_orange/lamp_red | 35.1 | 29.7 | 29.7 | clear/clear | wall_grey | 9.2 | 0.0 |
| 0.3 | shipped | car_blue/wall_grey | 29.8 | 28.3 | 24.1 | clear/clear | wall_grey | 9.2 | 0.0 |
| 0.3 | shipped | lamp_green/wall_grey | 34.5 | 31.7 | 36.3 | clear/clear | wall_grey | 9.2 | 0.0 |
| 0.3 | measurement | lamp_red/lamp_green | 85.5 | 78.1 | 78.1 | clear/clear | wall_grey | 9.3 | 0.0 |
| 0.3 | measurement | sign_orange/lamp_green | 43.8 | 42.3 | 42.3 | clear/clear | wall_grey | 9.3 | 0.0 |
| 0.3 | measurement | sign_orange/lamp_red | 32.6 | 27.5 | 27.5 | clear/clear | wall_grey | 9.3 | 0.0 |
| 0.3 | measurement | car_blue/wall_grey | 30.4 | 28.7 | 23.9 | clear/clear | wall_grey | 9.3 | 0.0 |
| 0.3 | measurement | lamp_green/wall_grey | 37.0 | 34.4 | 39.9 | clear/clear | wall_grey | 9.3 | 0.0 |
| 0.5 | shipped | lamp_red/lamp_green | 84.7 | 82.3 | 82.3 | clear/clear | wall_grey | 10.6 | 0.0 |
| 0.5 | shipped | sign_orange/lamp_green | 41.7 | 46.2 | 46.2 | clear/clear | wall_grey | 10.6 | 0.0 |
| 0.5 | shipped | sign_orange/lamp_red | 35.1 | 27.2 | 27.2 | clear/clear | wall_grey | 10.6 | 0.0 |
| 0.5 | shipped | car_blue/wall_grey | 29.8 | 27.3 | 22.5 | clear/clear | wall_grey | 10.6 | 0.0 |
| 0.5 | shipped | lamp_green/wall_grey | 34.5 | 31.3 | 36.8 | clear/clear | wall_grey | 10.6 | 0.0 |
| 0.5 | measurement | lamp_red/lamp_green | 85.5 | 83.2 | 83.2 | clear/clear | wall_grey | 10.7 | 0.0 |
| 0.5 | measurement | sign_orange/lamp_green | 43.8 | 48.1 | 48.1 | clear/clear | wall_grey | 10.7 | 0.0 |
| 0.5 | measurement | sign_orange/lamp_red | 32.6 | 25.0 | 25.0 | cue/cue | wall_grey | 10.7 | 0.0 |
| 0.5 | measurement | car_blue/wall_grey | 30.4 | 27.6 | 22.2 | clear/clear | wall_grey | 10.7 | 0.0 |
| 0.5 | measurement | lamp_green/wall_grey | 37.0 | 34.5 | 40.8 | clear/clear | wall_grey | 10.7 | 0.0 |
| 0.7 | shipped | lamp_red/lamp_green | 84.7 | 86.5 | 84.9 | clear/clear | lamp_red,wall_grey | 11.1 | 3.0 |
| 0.7 | shipped | sign_orange/lamp_green | 41.7 | 54.7 | 54.7 | clear/clear | lamp_red,wall_grey | 11.1 | 3.0 |
| 0.7 | shipped | sign_orange/lamp_red | 35.1 | 23.9 | 22.4 | cue/cue | lamp_red,wall_grey | 11.1 | 3.0 |
| 0.7 | shipped | car_blue/wall_grey | 29.8 | 25.8 | 20.5 | clear/clear | lamp_red,wall_grey | 11.1 | 3.0 |
| 0.7 | shipped | lamp_green/wall_grey | 34.5 | 30.7 | 36.8 | clear/clear | lamp_red,wall_grey | 11.1 | 3.0 |
| 0.7 | measurement | lamp_red/lamp_green | 85.5 | 85.5 | 85.7 | clear/clear | lamp_red,wall_grey | 11.3 | 2.3 |
| 0.7 | measurement | sign_orange/lamp_green | 43.8 | 56.1 | 56.1 | clear/clear | lamp_red,wall_grey | 11.3 | 2.3 |
| 0.7 | measurement | sign_orange/lamp_red | 32.6 | 20.3 | 20.3 | cue/cue | lamp_red,wall_grey | 11.3 | 2.3 |
| 0.7 | measurement | car_blue/wall_grey | 30.4 | 26.5 | 20.7 | clear/clear | lamp_red,wall_grey | 11.3 | 2.3 |
| 0.7 | measurement | lamp_green/wall_grey | 37.0 | 34.7 | 41.3 | clear/clear | lamp_red,wall_grey | 11.3 | 2.3 |
| 1.0 | shipped | lamp_red/lamp_green | 84.7 | 79.7 | 76.5 | clear/clear | lamp_red,wall_grey | 11.2 | 2.5 |
| 1.0 | shipped | sign_orange/lamp_green | 41.7 | 59.7 | 59.7 | clear/clear | lamp_red,wall_grey | 11.2 | 2.5 |
| 1.0 | shipped | sign_orange/lamp_red | 35.1 | 19.3 | 21.1 | cue/cue | lamp_red,wall_grey | 11.2 | 2.5 |
| 1.0 | shipped | car_blue/wall_grey | 29.8 | 25.9 | 33.6 | clear/clear | lamp_red,wall_grey | 11.2 | 2.5 |
| 1.0 | shipped | lamp_green/wall_grey | 34.5 | 28.6 | 25.4 | clear/clear | lamp_red,wall_grey | 11.2 | 2.5 |
| 1.0 | measurement | lamp_red/lamp_green | 85.5 | 78.8 | 76.0 | clear/clear | lamp_red,wall_grey | 11.3 | 2.0 |
| 1.0 | measurement | sign_orange/lamp_green | 43.8 | 60.5 | 60.5 | clear/clear | lamp_red,wall_grey | 11.3 | 2.0 |
| 1.0 | measurement | sign_orange/lamp_red | 32.6 | 16.8 | 19.0 | cue/cue | lamp_red,wall_grey | 11.3 | 2.0 |
| 1.0 | measurement | car_blue/wall_grey | 30.4 | 30.5 | 38.0 | clear/clear | lamp_red,wall_grey | 11.3 | 2.0 |
| 1.0 | measurement | lamp_green/wall_grey | 37.0 | 33.3 | 29.1 | clear/clear | lamp_red,wall_grey | 11.3 | 2.0 |

# How far B moves from A (dE00 of each object under the simulation), scene `test`

| kind | sev | mode | lamp_red A->B | lamp_green A->B | sign_orange A->B | car_blue A->B |
|---|---|---|---|---|---|---|
| deutan | 0.0 | shipped | n/a | n/a | n/a | n/a |
| deutan | 0.0 | measurement | n/a | n/a | n/a | n/a |
| deutan | 0.3 | shipped | 15.7 | 11.1 | 5.7 | 2.4 |
| deutan | 0.3 | measurement | 16.1 | 11.3 | 5.7 | 2.2 |
| deutan | 0.5 | shipped | 25.4 | 16.7 | 8.1 | 3.5 |
| deutan | 0.5 | measurement | 26.0 | 16.9 | 8.2 | 3.2 |
| deutan | 0.7 | shipped | 34.0 | 21.4 | 9.8 | 4.3 |
| deutan | 0.7 | measurement | 34.6 | 21.6 | 10.0 | 3.9 |
| deutan | 1.0 | shipped | 43.9 | 27.2 | 11.7 | 5.3 |
| deutan | 1.0 | measurement | 44.5 | 27.4 | 11.9 | 4.8 |
| protan | 0.0 | shipped | n/a | n/a | n/a | n/a |
| protan | 0.0 | measurement | n/a | n/a | n/a | n/a |
| protan | 0.3 | shipped | 10.2 | 11.7 | 5.1 | 2.5 |
| protan | 0.3 | measurement | 10.6 | 11.9 | 5.1 | 2.2 |
| protan | 0.5 | shipped | 17.2 | 17.8 | 7.4 | 3.7 |
| protan | 0.5 | measurement | 17.8 | 18.1 | 7.5 | 3.3 |
| protan | 0.7 | shipped | 24.9 | 22.9 | 9.3 | 4.6 |
| protan | 0.7 | measurement | 25.6 | 23.2 | 9.4 | 4.2 |
| protan | 1.0 | shipped | 39.3 | 27.9 | 11.5 | 5.8 |
| protan | 1.0 | measurement | 40.4 | 28.1 | 11.7 | 5.2 |
| tritan | 0.0 | shipped | n/a | n/a | n/a | n/a |
| tritan | 0.0 | measurement | n/a | n/a | n/a | n/a |
| tritan | 0.3 | shipped | 2.0 | 5.4 | 4.6 | 2.6 |
| tritan | 0.3 | measurement | 2.0 | 5.6 | 4.5 | 2.4 |
| tritan | 0.5 | shipped | 1.4 | 8.6 | 9.0 | 4.9 |
| tritan | 0.5 | measurement | 1.6 | 9.0 | 8.8 | 4.5 |
| tritan | 0.7 | shipped | 5.3 | 13.6 | 17.2 | 10.4 |
| tritan | 0.7 | measurement | 3.9 | 14.0 | 16.6 | 9.5 |
| tritan | 1.0 | shipped | 6.0 | 23.3 | 29.0 | 24.5 |
| tritan | 1.0 | measurement | 4.8 | 23.9 | 27.8 | 23.5 |

# city_street counts and recoloured objects (scope Whole scene); counts = clear/robust/unchecked/cue/unresolved

| kind | sev | mode | counts | recoloured / objects read | lamp objects recoloured |
|---|---|---|---|---|---|
| deutan | 0.0 | shipped | None/None/None/None/None | 0/0 | - |
| deutan | 0.0 | measurement | None/None/None/None/None | 0/0 | - |
| deutan | 0.3 | shipped | 144/0/8/6/6 | 9/56 | - |
| deutan | 0.3 | measurement | 146/0/5/8/7 | 14/56 | - |
| deutan | 0.5 | shipped | 135/0/14/5/1 | 6/56 | - |
| deutan | 0.5 | measurement | 140/0/11/3/6 | 9/56 | - |
| deutan | 0.7 | shipped | 128/0/14/2/4 | 6/56 | - |
| deutan | 0.7 | measurement | 122/0/7/6/8 | 8/56 | pedestrian_signal_1_lamp_green |
| deutan | 1.0 | shipped | 122/5/0/8/8 | 6/56 | - |
| deutan | 1.0 | measurement | 119/12/0/5/4 | 7/56 | - |
| protan | 0.0 | shipped | None/None/None/None/None | 0/0 | - |
| protan | 0.0 | measurement | None/None/None/None/None | 0/0 | - |
| protan | 0.3 | shipped | 144/0/7/7/6 | 12/56 | - |
| protan | 0.3 | measurement | 148/0/4/7/9 | 14/56 | - |
| protan | 0.5 | shipped | 146/0/5/9/6 | 12/56 | - |
| protan | 0.5 | measurement | 144/0/6/8/6 | 11/56 | - |
| protan | 0.7 | shipped | 133/0/12/3/6 | 9/56 | pedestrian_signal_1_lamp_red |
| protan | 0.7 | measurement | 133/0/10/5/7 | 11/56 | pedestrian_signal_1_lamp_red |
| protan | 1.0 | shipped | 139/10/0/7/5 | 9/56 | - |
| protan | 1.0 | measurement | 124/11/0/5/7 | 9/56 | - |
| tritan | 0.0 | shipped | None/None/None/None/None | 0/0 | - |
| tritan | 0.0 | measurement | None/None/None/None/None | 0/0 | - |
| tritan | 0.3 | shipped | 148/0/8/4/8 | 21/56 | - |
| tritan | 0.3 | measurement | 143/0/7/6/7 | 20/56 | - |
| tritan | 0.5 | shipped | 137/0/10/5/5 | 26/56 | - |
| tritan | 0.5 | measurement | 138/0/5/6/9 | 14/56 | - |
| tritan | 0.7 | shipped | 147/0/5/6/9 | 27/56 | - |
| tritan | 0.7 | measurement | 139/0/3/5/12 | 17/56 | - |
| tritan | 1.0 | shipped | 150/5/0/2/11 | 31/56 | - |
| tritan | 1.0 | measurement | 142/6/0/2/12 | 9/56 | - |