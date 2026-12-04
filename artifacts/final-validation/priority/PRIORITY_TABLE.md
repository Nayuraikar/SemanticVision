# Priority validation (real GLB scenes; protan 1.0; one run per activity; P recomputed from A,T,S,V,F)

Formula checked: P = clamp(max(F, A*(0.5+0.5T)*(0.75+0.25S)*(0.75+0.25V)),0,1) (docs/PRIORITY.md, unchanged).


## road  (standIn=True, activities: Cross the road, Walk along the pavement, Drive a car, Free explore)

| activity | top-3 (id, role, A,T,S,V,F, P) | #floor-bound in top12 | UI top-1 == engine top-1 | solver tags |
|---|---|---|---|---|
| Cross the road | works_lamp status_indicator A0.05 T0.50 S0.96 V0.25 F0.60 P0.600; veh7 agent A1.00 T0.63 S0.50 V0.35 F0.00 P0.598; veh11_ind status_indicator A1.00 T0.56 S0.50 V0.50 F0.00 P0.597 | 1 | True | 12 |
| Walk along the pavement | works_lamp status_indicator A0.05 T0.50 S0.96 V0.00 F0.60 P0.600; veh11_ind status_indicator A0.05 T0.73 S0.50 V0.19 F0.60 P0.600; veh11 agent A0.05 T0.72 S0.50 V0.03 F0.60 P0.600 | 3 | True | 12 |
| Drive a car | veh11_ind status_indicator A1.00 T0.75 S0.50 V0.28 F0.60 P0.627; veh14_ind status_indicator A1.00 T0.79 S0.50 V0.20 F0.60 P0.625; veh11_ind_r status_indicator A1.00 T0.73 S0.50 V0.29 F0.60 P0.625 | 4 | True | 12 |
| Free explore | veh14_ind status_indicator A0.50 T0.76 S0.50 V0.25 F0.60 P0.600; veh14 agent A0.50 T0.76 S0.50 V0.24 F0.60 P0.600; veh14_brake status_indicator A0.50 T0.75 S0.87 V0.28 F0.60 P0.600 | 8 | True | 12 |

Top-12 overlap pairs: Cross the road/Walk along the pavement=3, Cross the road/Drive a car=4, Cross the road/Free explore=2, Walk along the pavement/Drive a car=3, Walk along the pavement/Free explore=1, Drive a car/Free explore=10

Objects whose A differs across activities: 108/112

## airport  (standIn=False, activities: Find departure gate, Collect baggage, Navigate terminal, Board a flight, Free explore)

| activity | top-3 (id, role, A,T,S,V,F, P) | #floor-bound in top12 | UI top-1 == engine top-1 | solver tags |
|---|---|---|---|---|
| Find departure gate | gate_4_sign_board wayfinding A1.00 T0.50 S0.50 V0.22 F0.00 P0.528; gate_5_sign_board wayfinding A1.00 T0.50 S0.50 V0.14 F0.00 P0.514; gate_8_sign_board wayfinding A1.00 T0.50 S0.50 V0.12 F0.00 P0.512 | 0 | True | 12 |
| Collect baggage | baggage_tag_25_red structure_decor A1.00 T0.50 S0.50 V0.16 F0.00 P0.519; baggage_suitcase_28_olive structure_decor A1.00 T0.50 S0.50 V0.16 F0.00 P0.519; baggage_tag_28_olive structure_decor A1.00 T0.50 S0.50 V0.16 F0.00 P0.519 | 0 | True | 12 |
| Navigate terminal | gate_4_sign_board wayfinding A1.00 T0.50 S0.50 V0.22 F0.00 P0.528; apron_service_zone_cone_12 hazard A1.00 T0.50 S0.50 V0.14 F0.00 P0.516; gate_5_sign_board wayfinding A1.00 T0.50 S0.50 V0.14 F0.00 P0.515 | 0 | True | 12 |
| Board a flight | gate_6_green_status_lamp status_indicator A1.00 T0.50 S0.77 V0.14 F0.00 P0.555; gate_2_green_status_lamp status_indicator A1.00 T0.50 S0.77 V0.14 F0.00 P0.555; gate_7_green_status_lamp status_indicator A1.00 T0.50 S0.77 V0.14 F0.00 P0.555 | 0 | True | 12 |
| Free explore | gate_6_green_status_lamp status_indicator A0.50 T0.50 S1.00 V0.15 F0.00 P0.295; gate_2_green_status_lamp status_indicator A0.50 T0.50 S1.00 V0.15 F0.00 P0.295; gate_7_green_status_lamp status_indicator A0.50 T0.50 S1.00 V0.14 F0.00 P0.295 | 0 | True | 12 |

Top-12 overlap pairs: Find departure gate/Collect baggage=0, Find departure gate/Navigate terminal=5, Find departure gate/Board a flight=3, Find departure gate/Free explore=3, Collect baggage/Navigate terminal=0, Collect baggage/Board a flight=0, Collect baggage/Free explore=0, Navigate terminal/Board a flight=0, Navigate terminal/Free explore=0, Board a flight/Free explore=12

Objects whose A differs across activities: 260/260

## supermarket  (standIn=False, activities: Find a product, Compare products, Shop for items, Checkout, Free explore)

| activity | top-3 (id, role, A,T,S,V,F, P) | #floor-bound in top12 | UI top-1 == engine top-1 | solver tags |
|---|---|---|---|---|
| Find a product | category_band_left_07_bakery_brown structure_decor A1.00 T0.50 S0.50 V0.23 F0.00 P0.531; category_band_right_06_bakery_brown structure_decor A1.00 T0.50 S0.50 V0.23 F0.00 P0.531; category_band_left_03_bakery_brown structure_decor A1.00 T0.50 S0.50 V0.23 F0.00 P0.531 | 0 | True | 12 |
| Compare products | endcap_2_tab_local neutral A1.00 T0.50 S0.50 V0.13 F0.00 P0.513; endcap_3_tab_local neutral A1.00 T0.50 S0.50 V0.13 F0.00 P0.513; endcap_1_tab_local neutral A1.00 T0.50 S0.50 V0.13 F0.00 P0.513 | 0 | True | 12 |
| Shop for items | produce_stand_pear_green structure_decor A1.00 T0.50 S0.50 V0.24 F0.00 P0.532; produce_stand_pepper_red structure_decor A1.00 T0.50 S0.50 V0.24 F0.00 P0.532; pack_soap_marine_blue_gondola_2_east_l2_09 neutral A1.00 T0.50 S0.50 V0.24 F0.00 P0.531 | 0 | True | 12 |
| Checkout | checkout_2_beacon status_indicator A1.00 T0.50 S0.72 V0.09 F0.00 P0.537; checkout_4_beacon status_indicator A1.00 T0.50 S0.72 V0.09 F0.00 P0.537; checkout_3_beacon status_indicator A1.00 T0.50 S0.72 V0.00 F0.00 P0.523 | 0 | True | 12 |
| Free explore | floor_scrubber_strobe surface_path A0.50 T0.50 S1.00 V0.01 F0.00 P0.282; freezer_lamp_03_bar status_indicator A0.50 T0.50 S0.75 V0.06 F0.00 P0.269; freezer_lamp_07_bar status_indicator A0.50 T0.50 S0.75 V0.06 F0.00 P0.269 | 0 | True | 5 |

Top-12 overlap pairs: Find a product/Compare products=0, Find a product/Shop for items=0, Find a product/Checkout=0, Find a product/Free explore=4, Compare products/Shop for items=0, Compare products/Checkout=0, Compare products/Free explore=0, Shop for items/Checkout=0, Shop for items/Free explore=2, Checkout/Free explore=0

Objects whose A differs across activities: 477/485

## industrial  (standIn=False, activities: Monitor machinery, Operate equipment, Inspect a fault, Free explore)

| activity | top-3 (id, role, A,T,S,V,F, P) | #floor-bound in top12 | UI top-1 == engine top-1 | solver tags |
|---|---|---|---|---|
| Monitor machinery | valve_10_indicator_green status_indicator A1.00 T0.50 S0.94 V0.18 F0.00 P0.588; valve_18_indicator_green status_indicator A1.00 T0.50 S0.94 V0.17 F0.00 P0.585; valve_4_indicator_green status_indicator A1.00 T0.50 S0.94 V0.17 F0.00 P0.585 | 0 | True | 12 |
| Operate equipment | valve_17_handle_red interactive A1.00 T0.50 S0.50 V0.38 F0.00 P0.555; valve_19_handle_red interactive A1.00 T0.50 S0.50 V0.38 F0.00 P0.554; valve_3_handle_red interactive A1.00 T0.50 S0.50 V0.37 F0.00 P0.554 | 0 | True | 12 |
| Inspect a fault | annunciator_panel_1_lamp_7_red status_indicator A1.00 T0.50 S0.93 V0.24 F0.80 P0.800; annunciator_panel_2_lamp_19_red status_indicator A1.00 T0.50 S0.93 V0.24 F0.80 P0.800; annunciator_panel_3_lamp_31_red status_indicator A1.00 T0.50 S0.93 V0.24 F0.80 P0.800 | 12 | True | 12 |
| Free explore | annunciator_panel_1_lamp_7_red status_indicator A0.50 T0.50 S0.96 V0.07 F0.80 P0.800; annunciator_panel_2_lamp_19_red status_indicator A0.50 T0.50 S0.96 V0.07 F0.80 P0.800; annunciator_panel_3_lamp_31_red status_indicator A0.50 T0.50 S0.96 V0.07 F0.80 P0.800 | 12 | True | 12 |

Top-12 overlap pairs: Monitor machinery/Operate equipment=0, Monitor machinery/Inspect a fault=0, Monitor machinery/Free explore=0, Operate equipment/Inspect a fault=0, Operate equipment/Free explore=0, Inspect a fault/Free explore=12

Objects whose A differs across activities: 436/436

## railway  (standIn=False, activities: Find a platform, Board a train, Navigate the station, Wait for a train, Free explore)

| activity | top-3 (id, role, A,T,S,V,F, P) | #floor-bound in top12 | UI top-1 == engine top-1 | solver tags |
|---|---|---|---|---|
| Find a platform | train_line1_west_tail_lamp_r status_indicator A0.05 T0.78 S0.50 V0.03 F0.60 P0.600; train_line1_west_tail_lamp_l status_indicator A0.05 T0.74 S0.50 V0.03 F0.60 P0.600; exit_sign_A_lamp wayfinding A1.00 T0.50 S0.98 V0.03 F0.00 P0.565 | 2 | True | 12 |
| Board a train | platform_edge_lamp_west_01 status_indicator A1.00 T0.50 S1.00 V0.04 F0.00 P0.571; platform_edge_lamp_west_02 status_indicator A1.00 T0.50 S1.00 V0.04 F0.00 P0.571; platform_edge_lamp_west_03 status_indicator A1.00 T0.50 S1.00 V0.04 F0.00 P0.571 | 0 | True | 12 |
| Navigate the station | mezz_sign_b_badge_line_13_teal wayfinding A1.00 T0.50 S0.50 V0.21 F0.00 P0.526; mezz_sign_c_badge_line_14_rose wayfinding A1.00 T0.50 S0.50 V0.19 F0.00 P0.524; route_map_mezz_line_13_teal_seg1 wayfinding A1.00 T0.50 S0.50 V0.19 F0.00 P0.524 | 0 | True | 12 |
| Wait for a train | platform_edge_lamp_east_01 status_indicator A1.00 T0.50 S0.96 V0.04 F0.00 P0.564; platform_edge_lamp_west_01 status_indicator A1.00 T0.50 S0.96 V0.04 F0.00 P0.564; platform_edge_lamp_west_02 status_indicator A1.00 T0.50 S0.96 V0.04 F0.00 P0.564 | 0 | True | 12 |
| Free explore | train_line2_east_car3_door_leaf_b structure_decor A0.50 T0.77 S0.50 V0.05 F0.60 P0.600; train_line2_east_car3_window_strip structure_decor A0.50 T0.77 S0.50 V0.01 F0.60 P0.600; train_line2_east_car3_door_lamp status_indicator A0.50 T0.77 S0.57 V0.03 F0.60 P0.600 | 8 | True | 5 |

Top-12 overlap pairs: Find a platform/Board a train=2, Find a platform/Navigate the station=4, Find a platform/Wait for a train=0, Find a platform/Free explore=0, Board a train/Navigate the station=0, Board a train/Wait for a train=4, Board a train/Free explore=2, Navigate the station/Wait for a train=0, Navigate the station/Free explore=0, Wait for a train/Free explore=0

Objects whose A differs across activities: 496/496

## hospital  (standIn=False, activities: Find a department, Find equipment, Navigate to exit, Inspect equipment, Free explore)

| activity | top-3 (id, role, A,T,S,V,F, P) | #floor-bound in top12 | UI top-1 == engine top-1 | solver tags |
|---|---|---|---|---|
| Find a department | icu_bay_3_monitor_alarm_lamp status_indicator A0.05 T0.50 S0.94 V0.08 F0.80 P0.800; central_monitor_bay3_alarm_lamp status_indicator A0.05 T0.50 S0.94 V0.08 F0.80 P0.800; annunciator_bay3_red_lamp status_indicator A0.05 T0.50 S0.94 V0.10 F0.80 P0.800 | 9 | True | 12 |
| Find equipment | icu_bay_3_monitor_alarm_lamp status_indicator A1.00 T0.50 S1.00 V0.02 F0.80 P0.800; central_monitor_bay3_alarm_lamp status_indicator A1.00 T0.50 S1.00 V0.02 F0.80 P0.800; annunciator_bay3_red_lamp status_indicator A0.05 T0.50 S1.00 V0.11 F0.80 P0.800 | 9 | True | 12 |
| Navigate to exit | icu_bay_2_monitor_alarm_lamp status_indicator A0.05 T0.50 S0.61 V0.00 F0.60 P0.600; central_monitor_bay2_alarm_lamp status_indicator A0.05 T0.50 S0.61 V0.00 F0.60 P0.600; central_monitor_bay6_alarm_lamp status_indicator A0.05 T0.50 S0.61 V0.00 F0.60 P0.600 | 6 | True | 12 |
| Inspect equipment | icu_bay_2_monitor_alarm_lamp status_indicator A1.00 T0.50 S0.96 V0.02 F0.80 P0.800; central_monitor_bay2_alarm_lamp status_indicator A1.00 T0.50 S0.96 V0.02 F0.80 P0.800; central_monitor_bay6_alarm_lamp status_indicator A1.00 T0.50 S0.96 V0.02 F0.80 P0.800 | 12 | True | 12 |
| Free explore | icu_bay_2_monitor_alarm_lamp status_indicator A0.50 T0.50 S1.00 V0.07 F0.80 P0.800; central_monitor_bay2_alarm_lamp status_indicator A0.50 T0.50 S1.00 V0.08 F0.80 P0.800; central_monitor_bay6_alarm_lamp status_indicator A0.50 T0.50 S1.00 V0.08 F0.80 P0.800 | 12 | True | 12 |

Top-12 overlap pairs: Find a department/Find equipment=9, Find a department/Navigate to exit=6, Find a department/Inspect equipment=4, Find a department/Free explore=4, Find equipment/Navigate to exit=6, Find equipment/Inspect equipment=4, Find equipment/Free explore=4, Navigate to exit/Inspect equipment=4, Navigate to exit/Free explore=4, Inspect equipment/Free explore=12

Objects whose A differs across activities: 439/451

**Totals**: 10676 object-activity samples, formula mismatches 0, P<F 0.