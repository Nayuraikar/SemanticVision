# Part 3: shipped vs measurement mode (same scene, observer, severity, scope; sim paused)
Shipped = Realistic lighting ON + Original geometry OFF (defaults). Measurement = Realistic OFF + Original geometry ON.

## Summary per case

| scene | observer | scope | mode | objects read | recoloured | counts (clear/robust/unchecked/cue/unresolved) | lamp-pair outcome |
|---|---|---|---|---|---|---|---|
| city_street | deutan 0.0 | whole | shipped | 0 | 0 | None/None/None/None/None | n/a |
| city_street | deutan 0.0 | whole | measurement | 0 | 0 | None/None/None/None/None | n/a |
| city_street | deutan 0.3 | whole | shipped | 56 | 9 | 144/0/8/6/6 | clear/clear |
| city_street | deutan 0.3 | whole | measurement | 56 | 14 | 146/0/5/8/7 | clear/clear |
| city_street | deutan 0.5 | whole | shipped | 56 | 6 | 135/0/14/5/1 | clear/clear |
| city_street | deutan 0.5 | whole | measurement | 56 | 9 | 140/0/11/3/6 | clear/clear |
| city_street | deutan 0.7 | whole | shipped | 56 | 6 | 128/0/14/2/4 | clear/clear |
| city_street | deutan 0.7 | whole | measurement | 56 | 8 | 122/0/7/6/8 | clear/clear |
| city_street | deutan 1.0 | whole | shipped | 56 | 6 | 122/5/0/8/8 | clear/clear |
| city_street | deutan 1.0 | whole | measurement | 56 | 7 | 119/12/0/5/4 | clear/clear |
| city_street | protan 0.0 | whole | shipped | 0 | 0 | None/None/None/None/None | n/a |
| city_street | protan 0.0 | whole | measurement | 0 | 0 | None/None/None/None/None | n/a |
| city_street | protan 0.3 | whole | shipped | 56 | 12 | 144/0/7/7/6 | clear/clear |
| city_street | protan 0.3 | whole | measurement | 56 | 14 | 148/0/4/7/9 | clear/clear |
| city_street | protan 0.5 | whole | shipped | 56 | 12 | 146/0/5/9/6 | clear/clear |
| city_street | protan 0.5 | whole | measurement | 56 | 11 | 144/0/6/8/6 | clear/clear |
| city_street | protan 0.7 | whole | shipped | 56 | 9 | 133/0/12/3/6 | clear/clear |
| city_street | protan 0.7 | whole | measurement | 56 | 11 | 133/0/10/5/7 | clear/clear |
| city_street | protan 1.0 | whole | shipped | 56 | 9 | 139/10/0/7/5 | cue/cue |
| city_street | protan 1.0 | whole | measurement | 56 | 9 | 124/11/0/5/7 | cue/cue |
| city_street | tritan 0.0 | whole | shipped | 0 | 0 | None/None/None/None/None | n/a |
| city_street | tritan 0.0 | whole | measurement | 0 | 0 | None/None/None/None/None | n/a |
| city_street | tritan 0.3 | whole | shipped | 56 | 21 | 148/0/8/4/8 | clear/clear |
| city_street | tritan 0.3 | whole | measurement | 56 | 20 | 143/0/7/6/7 | n/a |
| city_street | tritan 0.5 | whole | shipped | 56 | 26 | 137/0/10/5/5 | clear/clear |
| city_street | tritan 0.5 | whole | measurement | 56 | 14 | 138/0/5/6/9 | n/a |
| city_street | tritan 0.7 | whole | shipped | 56 | 27 | 147/0/5/6/9 | clear/clear |
| city_street | tritan 0.7 | whole | measurement | 56 | 17 | 139/0/3/5/12 | clear/clear |
| city_street | tritan 1.0 | whole | shipped | 56 | 31 | 150/5/0/2/11 | clear/clear |
| city_street | tritan 1.0 | whole | measurement | 56 | 9 | 142/6/0/2/12 | clear/clear |
| road | deutan 0.5 | whole | shipped | 28 | 9 | 37/0/16/6/0 | clear/clear |
| road | deutan 0.5 | whole | measurement | 37 | 9 | 81/0/8/14/0 | clear/clear |
| road | deutan 0.7 | medium | shipped | 28 | 2 | 34/0/1/21/0 | clear/clear |
| road | deutan 0.7 | medium | measurement | 37 | 4 | 74/0/2/19/1 | clear/clear |
| road | deutan 0.7 | whole | shipped | 28 | 10 | 34/0/4/18/0 | clear/clear |
| road | deutan 0.7 | whole | measurement | 37 | 12 | 74/0/10/12/0 | clear/clear |
| test | deutan 0.0 | whole | shipped | 0 | 0 | None/None/None/None/None | n/a |
| test | deutan 0.0 | whole | measurement | 0 | 0 | None/None/None/None/None | n/a |
| test | deutan 0.3 | whole | shipped | 5 | 1 | 8/0/1/1/0 | clear/clear |
| test | deutan 0.3 | whole | measurement | 5 | 3 | 7/0/1/1/1 | clear/clear |
| test | deutan 0.5 | whole | shipped | 5 | 2 | 8/0/1/1/0 | clear/clear |
| test | deutan 0.5 | whole | measurement | 5 | 1 | 6/0/2/1/1 | clear/clear |
| test | deutan 0.7 | whole | shipped | 5 | 1 | 7/0/1/2/0 | cue/cue |
| test | deutan 0.7 | whole | measurement | 5 | 1 | 6/0/2/1/1 | clear/clear |
| test | deutan 1.0 | whole | shipped | 5 | 2 | 7/1/0/2/0 | cue/cue |
| test | deutan 1.0 | whole | measurement | 5 | 2 | 5/3/0/1/1 | colour/robust |
| test | protan 0.0 | whole | shipped | 0 | 0 | None/None/None/None/None | n/a |
| test | protan 0.0 | whole | measurement | 0 | 0 | None/None/None/None/None | n/a |
| test | protan 0.3 | whole | shipped | 5 | 0 | 10/0/0/0/0 | clear/clear |
| test | protan 0.3 | whole | measurement | 5 | 1 | 9/0/0/0/1 | clear/clear |
| test | protan 0.5 | whole | shipped | 5 | 1 | 9/0/1/0/0 | clear/clear |
| test | protan 0.5 | whole | measurement | 5 | 2 | 7/0/2/1/0 | clear/clear |
| test | protan 0.7 | whole | shipped | 5 | 1 | 8/0/1/1/0 | clear/clear |
| test | protan 0.7 | whole | measurement | 5 | 2 | 7/0/3/0/0 | clear/clear |
| test | protan 1.0 | whole | shipped | 5 | 1 | 8/1/0/1/0 | clear/clear |
| test | protan 1.0 | whole | measurement | 5 | 3 | 7/2/0/1/0 | clear/clear |
| test | tritan 0.0 | whole | shipped | 0 | 0 | None/None/None/None/None | n/a |
| test | tritan 0.0 | whole | measurement | 0 | 0 | None/None/None/None/None | n/a |
| test | tritan 0.3 | whole | shipped | 5 | 1 | 9/0/1/0/0 | clear/clear |
| test | tritan 0.3 | whole | measurement | 5 | 1 | 9/0/0/0/1 | clear/clear |
| test | tritan 0.5 | whole | shipped | 5 | 1 | 9/0/1/0/0 | clear/clear |
| test | tritan 0.5 | whole | measurement | 5 | 1 | 8/0/0/1/1 | clear/clear |
| test | tritan 0.7 | whole | shipped | 5 | 2 | 8/0/1/1/0 | clear/clear |
| test | tritan 0.7 | whole | measurement | 5 | 2 | 8/0/0/1/1 | clear/clear |
| test | tritan 1.0 | whole | shipped | 5 | 2 | 8/0/0/1/1 | clear/clear |
| test | tritan 1.0 | whole | measurement | 5 | 2 | 8/0/0/1/1 | clear/clear |

## Outcome flips (pairs present in both modes whose app outcome differs; sev>0)

| case | pair | shipped | measurement | shipped dE B->C | measurement dE B->C |
|---|---|---|---|---|---|
| city_street deutan 0.5 whole | building_3_door / traffic_light_1_lamp_green | cue | colour | 13.7->24.7 | 15.2->25.9 |
| city_street deutan 0.7 whole | building_3_door / traffic_light_1_lamp_green | colour | cue | 11.7->30.9 | 13.1->13.4 |
| city_street deutan 0.7 whole | traffic_light_1_lamp_green / tree_4_foliage_3 | colour | unresolved | 11.1->25.0 | 8.7->10.0 |
| city_street deutan 0.7 whole | car_2_headlight_left / pedestrian_signal_1_lamp_red | clear | cue | 25.0->25.0 | 24.7->24.7 |
| city_street deutan 0.7 whole | car_6_body / tree_4_foliage_3 | clear | colour | 26.1->32.8 | 20.9->25.8 |
| city_street deutan 0.7 whole | building_3_door / traffic_light_1_lamp_amber | colour | cue | 5.4->26.5 | 8.7->8.7 |
| city_street deutan 0.7 whole | ground_plane / traffic_light_1_lamp_amber | colour | unresolved | 11.4->32.1 | 21.6->24.2 |
| city_street deutan 0.7 whole | car_6_body / tree_4_foliage_1 | clear | colour | 28.3->41.3 | 21.0->29.5 |
| city_street deutan 0.7 whole | building_3_door / car_6_body | colour | cue | 21.3->32.0 | 16.5->21.1 |
| city_street deutan 1.0 whole | car_2_front_bumper / ground_plane | unresolved | clear | 23.1->23.1 | 31.5->35.9 |
| city_street deutan 1.0 whole | car_6_body / tree_4_foliage_3 | unresolved | colour | 25.0->24.7 | 20.1->36.4 |
| city_street deutan 1.0 whole | car_6_body / traffic_light_1_lamp_green | cue | colour | 21.5->23.0 | 22.0->39.3 |
| city_street deutan 1.0 whole | car_2_front_bumper / car_6_body | cue | colour | 22.7->23.4 | 22.1->37.9 |
| city_street deutan 1.0 whole | building_3_door / car_2_front_bumper | cue | colour | 19.1->19.1 | 19.1->24.5 |
| city_street deutan 1.0 whole | building_3_door / car_6_body | cue | colour | 22.1->24.4 | 17.0->32.5 |
| city_street protan 0.3 whole | building_3_door / traffic_light_1_lamp_amber | cue | colour | 5.8->11.7 | 9.2->14.5 |
| city_street protan 0.3 whole | building_3_roof_edge / pedestrian_signal_1_button | colour | unresolved | 11.1->12.0 | 9.1->10.6 |
| city_street protan 0.5 whole | ground_plane / traffic_light_1_visor_green | colour | clear | 20.1->39.0 | 33.2->33.2 |
| city_street protan 0.5 whole | building_3_door / traffic_light_1_lamp_amber | cue | colour | 5.4->11.6 | 8.9->21.4 |
| city_street protan 0.7 whole | car_2_headlight_left / pedestrian_signal_1_lamp_red | clear | cue | 27.4->24.0 | 23.6->22.2 |
| city_street protan 0.7 whole | car_6_body / tree_4_foliage_3 | clear | colour | 27.7->37.4 | 22.1->34.9 |
| city_street protan 0.7 whole | building_3_door / traffic_light_1_lamp_amber | colour | cue | 5.2->21.5 | 8.8->10.8 |
| city_street protan 1.0 whole | building_3_door / traffic_light_1_lamp_green | cue | colour | 7.0->24.4 | 9.4->29.0 |
| city_street protan 1.0 whole | car_2_headlight_left / pedestrian_signal_1_lamp_red | clear | cue | 27.1->27.1 | 22.3->22.3 |
| city_street protan 1.0 whole | car_6_body / tree_4_foliage_3 | clear | colour | 27.0->37.3 | 21.8->37.5 |
| city_street protan 1.0 whole | car_6_body / car_6_front_bumper | cue | colour | 23.3->25.0 | 22.3->25.8 |
| city_street tritan 0.3 whole | building_3_roof_edge / traffic_light_1_visor_green | unresolved | colour | 6.6->7.6 | 15.1->16.7 |
| city_street tritan 0.3 whole | bollard_2 / car_2_body | clear | cue | 25.4->25.4 | 24.0->23.8 |
| city_street tritan 0.3 whole | car_2_front_bumper / car_6_body | colour | cue | 22.7->26.6 | 22.1->22.2 |
| city_street tritan 0.3 whole | building_3_door / traffic_light_1_lamp_amber | cue | colour | 6.1->14.3 | 9.3->13.6 |
| city_street tritan 0.3 whole | building_3_roof_edge / pedestrian_signal_1_button | colour | unresolved | 11.0->12.0 | 9.0->10.6 |
| city_street tritan 0.7 whole | car_2_side_window_right / traffic_light_1_lamp_green | unresolved | colour | 11.0->11.5 | 10.6->31.5 |
| city_street tritan 1.0 whole | ground_plane / traffic_light_1_lamp_green | unresolved | clear | 13.8->27.8 | 24.5->24.5 |
| city_street tritan 1.0 whole | car_2_front_bumper / ground_plane | unresolved | clear | 21.8->23.0 | 29.7->30.4 |
| city_street tritan 1.0 whole | bollard_2 / stop_line_west | model-dependent | colour | 30.5->32.0 | 24.1->30.3 |
| city_street tritan 1.0 whole | building_3_window_10 / car_6_body | colour | unresolved | 13.4->32.9 | 15.9->24.7 |
| road deutan 0.5 whole | bystander1 / sig_E_amber | colour | cue | 8.2->18.3 | 10.0->10.0 |
| road deutan 0.5 whole | sig_E_amber / sig_E_red | colour | cue | 29.9->36.8 | 34.4->34.4 |
| road deutan 0.5 whole | sig_E_amber / veh6 | colour | cue | 10.5->21.5 | 13.7->13.7 |
| road deutan 0.5 whole | veh2_ind / veh6 | colour | cue | 11.1->20.9 | 12.4->12.4 |
| road deutan 0.5 whole | bystander1 / sig_E_red | colour | cue | 34.1->46.5 | 26.4->26.4 |
| road deutan 0.5 whole | bystander1 / veh2_ind | colour | cue | 9.8->18.7 | 9.1->9.1 |
| road deutan 0.5 whole | sig_E_red / veh6 | colour | cue | 29.7->42.0 | 21.5->21.5 |
| road deutan 0.5 whole | sig_E_green / veh0 | colour | clear | 22.0->27.5 | 38.2->53.3 |
| road deutan 0.7 medium | sig_E_red / veh6 | cue | colour | 29.9->31.4 | 20.8->41.7 |
| road deutan 0.7 medium | sig_E_green / veh0 | colour | clear | 20.0->32.8 | 37.5->41.4 |
| road deutan 0.7 whole | bystander1 / sig_E_amber | colour | cue | 7.8->17.5 | 9.8->10.6 |
| road deutan 0.7 whole | bystander1 / veh2_ind | colour | cue | 9.5->18.6 | 8.8->12.1 |
| road deutan 0.7 whole | sig_E_red / veh6 | cue | colour | 29.9->32.7 | 20.8->39.5 |
| road deutan 0.7 whole | veh0 / veh2_ind | cue | colour | 7.8->7.8 | 29.0->47.0 |
| road deutan 0.7 whole | sig_E_green / veh0 | colour | clear | 20.0->31.9 | 37.5->53.4 |
| road deutan 0.7 whole | sig_E_amber / veh0 | cue | colour | 9.6->9.6 | 30.4->49.0 |
| test deutan 0.3 whole | sign_orange / wall_grey | clear | unresolved | 26.2->26.2 | 24.1->24.6 |
| test deutan 0.5 whole | sign_orange / wall_grey | clear | colour | 26.2->22.1 | 24.1->27.1 |
| test deutan 0.5 whole | lamp_red / wall_grey | clear | unresolved | 26.3->29.5 | 24.9->24.9 |
| test deutan 0.7 whole | sign_orange / wall_grey | clear | colour | 26.3->32.5 | 24.1->31.1 |
| test deutan 0.7 whole | lamp_red / wall_grey | clear | unresolved | 25.5->25.5 | 24.2->24.2 |
| test deutan 0.7 whole | lamp_green / lamp_red | cue | clear | 24.7->24.7 | 25.2->25.2 |
| test deutan 1.0 whole | sign_orange / wall_grey | clear | colour | 26.3->30.5 | 24.1->31.6 |
| test deutan 1.0 whole | lamp_red / wall_grey | clear | unresolved | 25.5->18.9 | 24.2->24.2 |
| test deutan 1.0 whole | lamp_green / lamp_red | cue | colour | 17.4->12.5 | 17.9->26.5 |
| test protan 0.3 whole | sign_orange / wall_grey | clear | unresolved | 26.3->26.3 | 24.2->24.5 |
| test protan 0.5 whole | sign_orange / wall_grey | clear | colour | 26.3->28.9 | 24.2->27.0 |
| test protan 0.5 whole | lamp_red / sign_orange | clear | cue | 26.5->22.5 | 23.5->20.2 |
| test protan 0.7 whole | sign_orange / wall_grey | clear | colour | 26.4->11.9 | 24.3->27.9 |
| test protan 0.7 whole | lamp_red / sign_orange | cue | colour | 22.7->19.8 | 19.2->33.8 |
| test protan 1.0 whole | sign_orange / wall_grey | clear | colour | 26.5->11.8 | 24.4->26.5 |
| test tritan 0.3 whole | sign_orange / wall_grey | colour | unresolved | 23.5->25.4 | 21.7->24.0 |
| test tritan 0.5 whole | sign_orange / wall_grey | colour | unresolved | 22.8->25.3 | 21.2->24.2 |
| test tritan 0.5 whole | lamp_red / sign_orange | clear | cue | 27.2->27.2 | 25.0->25.0 |
| test tritan 0.7 whole | sign_orange / wall_grey | colour | unresolved | 22.9->25.6 | 21.3->24.5 |

Total flips: 71

## Object colours in both modes (named objects; A/B/C/D sRGB)
