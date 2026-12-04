/**
 * Common makers per Farm Calendar machine type, for the machine form's manufacturer
 * suggestions. Suggestions only: any maker can be typed, and the farm's own makers are shown
 * first. Keyed by Farm Calendar's machine_type codes.
 */
export const MACHINE_MAKERS: Record<string, string[]> = {
    tractor: ['John Deere', 'New Holland', 'Case IH', 'Fendt', 'Massey Ferguson', 'Claas', 'Kubota', 'Deutz-Fahr', 'Same',
        'Landini', 'McCormick', 'Valtra', 'Lamborghini', 'Steyr', 'Zetor', 'Antonio Carraro', 'Goldoni'],
    harvester: ['Claas', 'John Deere', 'New Holland', 'Case IH', 'Fendt', 'Deutz-Fahr', 'Laverda', 'Massey Ferguson', 'Sampo Rosenlew'],
    sprayer: ['Amazone', 'Hardi', 'Kuhn', 'Lemken', 'Kverneland', 'Berthoud', 'Caffini', 'Agrifac', 'Horsch'],
    seeder_planter: ['Amazone', 'Väderstad', 'Kverneland', 'Horsch', 'Lemken', 'Maschio Gaspardo', 'Kuhn', 'Monosem', 'Pöttinger'],
    fertiliser_spreader: ['Amazone', 'Kuhn', 'Rauch', 'Bogballe', 'Sulky', 'Kverneland'],
    tillage_implement: ['Lemken', 'Kverneland', 'Kuhn', 'Väderstad', 'Horsch', 'Pöttinger', 'Maschio Gaspardo', 'Gregoire Besson'],
    irrigation_equipment: ['Netafim', 'Rivulis', 'Valley', 'Lindsay', 'Rain Bird', 'Irrifrance', 'Ocmis'],
    uav: ['DJI', 'XAG', 'Parrot', 'Autel Robotics', 'Yuneec'],
    milking_robot: ['Lely', 'DeLaval', 'GEA', 'BouMatic', 'Fullwood Packo'],
    feeding_equipment: ['Trioliet', 'Siloking', 'Lucas G', 'Kuhn', 'Faresin', 'Storti', 'Seko'],
    trailer_transport: ['Krone', 'Fliegl', 'Joskin', 'Kröger', 'Annaburger'],
    utility_vehicle: ['Polaris', 'Can-Am', 'Kubota', 'John Deere', 'Kawasaki'],
    loader_handler: ['JCB', 'Manitou', 'Merlo', 'Claas', 'Kramer', 'Weidemann', 'Bobcat', 'Dieci'],
    manure_spreader: ['Joskin', 'Bergmann', 'Pichon', 'Samson', 'Fliegl', 'Kuhn'],
    mechanical_weeder: ['Einböck', 'Garford', 'Treffler', 'Hatzenbichler', 'Steketee', 'Kress'],
    forage_equipment: ['Krone', 'Claas', 'Pöttinger', 'Kuhn', 'Vicon', 'New Holland', 'Fella'],
    orchard_vineyard_equipment: ['Pellenc', 'ERO', 'Clemens', 'Braun'],
    post_harvest_equipment: ['Unitec', 'Greefa', 'Aweta'],
    milking_equipment: ['DeLaval', 'GEA', 'BouMatic', 'Fullwood Packo', 'Milkline'],
    barn_equipment: ['Lely', 'DeLaval', 'GEA', 'JOZ'],
    field_robot: ['Naïo Technologies', 'FarmDroid', 'Agrointelli', 'Ecorobotix'],
    compost_equipment: ['Backhus', 'Komptech', 'Menart'],
};
