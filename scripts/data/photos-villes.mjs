// Photos des villes (Pexels, licence gratuite : https://www.pexels.com/license/), 09/11/2026.
// Fichier : /img/villes/<slug>.webp (560 x 700). Une ville absente n'a pas encore de photo vérifiée.
export const PHOTOS_VILLES = {
  'aix-en-provence': 31990451,
  'ajaccio': 19466911,
  'annecy': 29406500,
  'antibes': 15009981,
  'arcachon': 9750550,
  'avignon': 30037003,
  'bayonne': 12069411,
  'biarritz': 11843489,
  'brest': 8013898,
  'caen': 17276266,
  'cannes': 38606077,
  'carcassonne': 21937147,
  'chamonix': 30052814,
  'clermont-ferrand': 31040756,
  'colmar': 32406265,
  'deauville': 13598487,
  'dijon': 30763567,
  'etretat': 4708637,
  'lille': 12040634,
  'lyon': 5773238,
  'marseille': 15878303,
  'megeve': 19727171,
  'menton': 29942554,
  'montpellier': 7143883,
  'nantes': 29477010,
  'nice': 18071382,
  'nimes': 18688863,
  'paris': 165804,
  'quebec': 14339477,
  'reims': 17444784,
  'rennes': 30504816,
  'rouen': 34803488,
  'saint-malo': 29944728,
  'saint-tropez': 29851528,
  'sarlat': 7929678,
  'strasbourg': 12336578,
  'toulouse': 30753301,
  'vannes': 32574447,
}
export const pexelsUrl = id => `https://www.pexels.com/photo/${id}/`

// Photos Wikimedia Commons (10/11/2026) pour les villes sans photo Pexels :
// licence libre avec attribution, auteur et licence affichés sous la photo.
// Relevées par le workflow « Photos Commons » (scripts/photos-commons.mjs).
export const PHOTOS_COMMONS = {
  "amsterdam": {
    "page": "https://commons.wikimedia.org/wiki/File:Amsterdam_Canals_-_July_2006.jpg",
    "auteur": "Diliff",
    "licence": "CC BY 2.5"
  },
  "angers": {
    "page": "https://commons.wikimedia.org/wiki/File:Angers_-_Tramway_-_Place_du_Ralliement.jpg",
    "auteur": "Émeric",
    "licence": "CC BY-SA 3.0"
  },
  "bordeaux": {
    "page": "https://commons.wikimedia.org/wiki/File:13-Bordeaux_-_porte_Saint-Eloi_(4).JPG",
    "auteur": "Orikrin1998",
    "licence": "CC BY 3.0"
  },
  "versailles": {
    "page": "https://commons.wikimedia.org/wiki/File:Versailles_Cath%C3%A9drale_Saint-Louis_Giebel.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "barcelone": {
    "page": "https://commons.wikimedia.org/wiki/File:Barcelona_Skyline_as_seen_from_Parc_G%C3%BCell.jpg",
    "auteur": "Chris Koerner from St. Louis, USA",
    "licence": "CC BY 2.0"
  },
  "saint-raphael": {
    "page": "https://commons.wikimedia.org/wiki/File:Plage_du_Veillat_et_baie_de_Saint-Rapha%C3%ABl_(avril_2019).JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 4.0"
  },
  "frejus": {
    "page": "https://commons.wikimedia.org/wiki/File:12_PAC_-_Var_-_Fr%C3%A9jus_-_Cathedrale_Saint-Leonce_(2012-06-07_14-29-55).jpg",
    "auteur": "Johan Allard",
    "licence": "CC BY-SA 4.0"
  },
  "hyeres": {
    "page": "https://commons.wikimedia.org/wiki/File:Presqu%27%C3%AEle_de_Giens_vue_du_ciel_-_Tombolo_et_salins_d%27Hy%C3%A8res.JPG",
    "auteur": "Yyuri1989",
    "licence": "CC BY-SA 3.0"
  },
  "cagnes-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_Grimaldi,_Cagnes-sur-Mer_P1030891.jpg",
    "auteur": "Miniwark",
    "licence": "CC BY-SA 4.0"
  },
  "le-havre": {
    "page": "https://commons.wikimedia.org/wiki/File:Plage_du_Havre_%C3%A0_mar%C3%A9e_basse_(juillet_2024).JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 4.0"
  },
  "aix-les-bains": {
    "page": "https://commons.wikimedia.org/wiki/File:Lac_du_Bourget_%C3%A0_Viviers.jpg",
    "auteur": "Jean-Paul Corlin",
    "licence": "CC BY-SA 4.0"
  },
  "blois": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Blois_-_Fa%C3%A7ade_des_Loges.jpg",
    "auteur": "Cussenot",
    "licence": "CC0"
  },
  "la-ciotat": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_Bec_de_l%27Aigle_et_l%27%C3%AEle_Verte.jpg",
    "auteur": "Thérèse Gaigé",
    "licence": "CC BY-SA 4.0"
  },
  "valence-drome": {
    "page": "https://commons.wikimedia.org/wiki/File:Valence_-_Esplanade_du_Champs_de_Mars_-_Kiosque_Peynet_-_Depuis_la_terrasse_du_mus%C3%A9e_d%27Art_et_d%27Arch%C3%A9ologie.jpg",
    "auteur": "Romainbehar",
    "licence": "CC0"
  },
  "les-deux-alpes": {
    "page": "https://commons.wikimedia.org/wiki/File:2alpes_230206.jpg",
    "auteur": "Wurzeller (talk) (Uploads)",
    "licence": "CC BY-SA 3.0"
  },
  "agde": {
    "page": "https://commons.wikimedia.org/wiki/File:Cap_d%27Agde_-_Port_Saint-Martin01.jpg",
    "auteur": "Spedona",
    "licence": "CC BY-SA 3.0"
  },
  "porto-vecchio": {
    "page": "https://commons.wikimedia.org/wiki/File:Plage_de_Palombaggia_(Corse_du_sud).jpg",
    "auteur": "Freddy DENEUX",
    "licence": "CC BY-SA 3.0"
  },
  "anglet": {
    "page": "https://commons.wikimedia.org/wiki/File:Panorama_ANGLET.JPG",
    "auteur": "TONIODELBARRIO6464",
    "licence": "CC BY-SA 3.0"
  },
  "capbreton": {
    "page": "https://commons.wikimedia.org/wiki/File:Estacade_de_Capbreton_au_coucher_de_soleil.jpg",
    "auteur": "Tangopaso",
    "licence": "Public domain"
  },
  "dunkerque": {
    "page": "https://commons.wikimedia.org/wiki/File:Malo-les-Bains_Villas_R02.jpg",
    "auteur": "Marc Ryckaert (MJJR)",
    "licence": "CC BY 3.0"
  },
  "saint-nazaire": {
    "page": "https://commons.wikimedia.org/wiki/File:Pont_de_Saint-Nazaire_20260101.jpg",
    "auteur": "Lantus",
    "licence": "CC BY-SA 3.0"
  },
  "albi": {
    "page": "https://commons.wikimedia.org/wiki/File:Albi_2014-02-22_19-52-00_-_Tarn_river_at_dusk_-_7236.jpg",
    "auteur": "PierreSelim",
    "licence": "CC BY 4.0"
  },
  "villeurbanne": {
    "page": "https://commons.wikimedia.org/wiki/File:H%C3%B4tel_de_ville_de_Villeurbanne_fa%C3%A7ade_sud.jpg",
    "auteur": "CHABERT Louis",
    "licence": "CC BY-SA 4.0"
  },
  "cholet": {
    "page": "https://commons.wikimedia.org/wiki/File:Place_Travot.jpg",
    "auteur": "Jujubier",
    "licence": "CC BY-SA 4.0"
  },
  "biscarrosse": {
    "page": "https://commons.wikimedia.org/wiki/File:Biscarrosse_Plage_2.JPG",
    "auteur": "Echtner",
    "licence": "CC BY 3.0"
  },
  "arles": {
    "page": "https://commons.wikimedia.org/wiki/File:Arles_-_2017-05-24_-_Roman_Amphitheatre_-_3804.jpg",
    "auteur": "PierreSelim",
    "licence": "CC BY 3.0"
  },
  "saint-remy-de-provence": {
    "page": "https://commons.wikimedia.org/wiki/File:Side_street_in_Saint-R%C3%A9my-de-Provence.jpg",
    "auteur": "londonexpat",
    "licence": "CC BY-SA 2.0"
  },
  "sainte-maxime": {
    "page": "https://commons.wikimedia.org/wiki/File:Digue_et_plage_de_Sainte-Maxime.jpg",
    "auteur": "André ALLIOT",
    "licence": "CC BY-SA 4.0"
  },
  "thonon-les-bains": {
    "page": "https://commons.wikimedia.org/wiki/File:Port_de_Rives_in_Thonon-les-Bains_11.jpg",
    "auteur": "Krzysztof Golik",
    "licence": "CC BY-SA 4.0"
  },
  "bourg-saint-maurice": {
    "page": "https://commons.wikimedia.org/wiki/File:Arc_1600_and_Bourg-Saint-Maurice.jpg",
    "auteur": "DimiTalen",
    "licence": "CC0"
  },
  "gerardmer": {
    "page": "https://commons.wikimedia.org/wiki/File:G%C3%A9rardmer_-_Lac_28.jpg",
    "auteur": "photography taken by Christophe.Finot",
    "licence": "CC BY-SA 3.0"
  },
  "tarbes": {
    "page": "https://commons.wikimedia.org/wiki/File:Place_de_Verdun,_Tarbes,_Hautes-Pyr%C3%A9n%C3%A9es,_France.jpg",
    "auteur": "Florent Pécassou",
    "licence": "CC BY-SA 4.0"
  },
  "cassis": {
    "page": "https://commons.wikimedia.org/wiki/File:Cassis-Port.jpg",
    "auteur": "Jean-Christophe BENOIST",
    "licence": "CC BY 3.0"
  },
  "calvi": {
    "page": "https://commons.wikimedia.org/wiki/File:0_Calvi_-_Port_et_citadelle_(1).JPG",
    "auteur": "Jean-Pol GRANDMONT",
    "licence": "CC BY-SA 3.0"
  },
  "lacanau": {
    "page": "https://commons.wikimedia.org/wiki/File:Lacanau-ocean_plage_2013(05).JPG",
    "auteur": "Azotte",
    "licence": "CC BY-SA 3.0"
  },
  "bagneres-de-luchon": {
    "page": "https://commons.wikimedia.org/wiki/File:Bagn%C3%A8res-de-Luchon_Thermes_4728.JPG",
    "auteur": "Reinhardhauke",
    "licence": "CC BY-SA 3.0"
  },
  "bandol": {
    "page": "https://commons.wikimedia.org/wiki/File:Bandol,_Department_Var,_Pavillon_near_the_port_(162235393).jpg",
    "auteur": "Julien Petter",
    "licence": "CC BY-SA 3.0"
  },
  "dinan": {
    "page": "https://commons.wikimedia.org/wiki/File:Dinan_(C%C3%B4tes-d%27Armor)_-_La_Rance_-_Le_port_de_Dinan-Lanvallay_(50523074807).jpg",
    "auteur": "Patrick from Compiègne, France",
    "licence": "CC BY-SA 2.0"
  },
  "perigueux": {
    "page": "https://commons.wikimedia.org/wiki/File:P%C3%A9rigueux_-_Vue_de_la_rive_est_-_02.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "dax": {
    "page": "https://commons.wikimedia.org/wiki/File:Old_bridge_over_the_Adour_river_in_Dax_(1).jpg",
    "auteur": "Krzysztof Golik",
    "licence": "CC BY-SA 4.0"
  },
  "vichy": {
    "page": "https://commons.wikimedia.org/wiki/File:Pavillons_du_parc_des_Sources,_Vichy.jpg",
    "auteur": "TCY",
    "licence": "CC BY-SA 4.0"
  },
  "fontainebleau": {
    "page": "https://commons.wikimedia.org/wiki/File:Fontainebleau_Ch%C3%A2teau_de_Fontainebleau_09.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "boulogne-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Boulogne-sur-Mer_-_Ville_Haute_-_Rampart_of_Fortifications_-_View_NW_on_Basilica_of_Notre-Dame_de_Boulogne_%26_Le_Ch%C3%A2teau_Comtal.jpg",
    "auteur": "Txllxt TxllxT",
    "licence": "CC BY-SA 4.0"
  },
  "boulogne-billancourt": {
    "page": "https://commons.wikimedia.org/wiki/File:Seine_@_Boulogne-Billancourt_(27710050453).jpg",
    "auteur": "Guilhem Vellut from Paris, France",
    "licence": "CC BY 2.0"
  },
  "montreuil": {
    "page": "https://commons.wikimedia.org/wiki/File:Montreuil_Croix_de_Chavaux.jpg",
    "auteur": "Damien Boilley",
    "licence": "CC BY 2.0"
  },
  "royan": {
    "page": "https://commons.wikimedia.org/wiki/File:00_2632_Royan-Plage.jpg",
    "auteur": "W. Bulach",
    "licence": "CC BY-SA 4.0"
  },
  "briancon": {
    "page": "https://commons.wikimedia.org/wiki/File:Brian%C3%A7on_Fort_du_Ch%C3%A2teau_Vue_sur_la_Cit%C3%A9_Vauban_1.jpg",
    "auteur": "Zairon",
    "licence": "CC BY 4.0"
  },
  "trouville-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Beach_of_Trouville-sur-mer.jpg",
    "auteur": "Philippe Alès",
    "licence": "CC BY-SA 4.0"
  },
  "concarneau": {
    "page": "https://commons.wikimedia.org/wiki/File:0_Concarneau_-_La_ville_Close_(1).JPG",
    "auteur": "Jean-Pol GRANDMONT",
    "licence": "CC BY 4.0"
  },
  "bergerac": {
    "page": "https://commons.wikimedia.org/wiki/File:Bergerac_-_View_in_late_afternoon.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "cahors": {
    "page": "https://commons.wikimedia.org/wiki/File:Right_bank_of_Lot_River_in_Cahors_03.jpg",
    "auteur": "Krzysztof Golik",
    "licence": "CC BY-SA 4.0"
  },
  "castres": {
    "page": "https://commons.wikimedia.org/wiki/File:Old_houses_by_the_Agout_river_in_Castres_(2).jpg",
    "auteur": "Krzysztof Golik",
    "licence": "CC BY-SA 4.0"
  },
  "agen": {
    "page": "https://commons.wikimedia.org/wiki/File:Agen_-_Pont-canal_-_01.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "vincennes": {
    "page": "https://commons.wikimedia.org/wiki/File:Side_of_the_Ch%C3%A2teau_de_Vincennes.jpg",
    "auteur": "DiscoA340",
    "licence": "CC BY-SA 4.0"
  },
  "rueil-malmaison": {
    "page": "https://commons.wikimedia.org/wiki/File:Rueil-Malmaison_Ch%C3%A2teau_de_Malmaison_3.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "lege-cap-ferret": {
    "page": "https://commons.wikimedia.org/wiki/File:CapFerret-phare%2Bplage1-byRundvald.jpg",
    "auteur": "Rundvald",
    "licence": "CC BY-SA 4.0"
  },
  "font-romeu": {
    "page": "https://commons.wikimedia.org/wiki/File:Four_solaire_001.jpg",
    "auteur": "H. Zell",
    "licence": "CC BY-SA 3.0"
  },
  "ax-les-thermes": {
    "page": "https://commons.wikimedia.org/wiki/File:Ax_les_Thermes_1.jpg",
    "auteur": "Jcb-caz-11",
    "licence": "CC BY-SA 4.0"
  },
  "dieppe": {
    "page": "https://commons.wikimedia.org/wiki/File:Dieppe_Port_de_Dieppe_Port_Quai_Henri_IV_3.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "evian-les-bains": {
    "page": "https://commons.wikimedia.org/wiki/File:CGN%C3%89vian1.jpg",
    "auteur": "Champeillant",
    "licence": "CC BY-SA 3.0"
  },
  "angouleme": {
    "page": "https://commons.wikimedia.org/wiki/File:Angoul%C3%AAme_H%C3%B4tel_de_ville_2012.jpg",
    "auteur": "JLPC",
    "licence": "CC BY-SA 3.0"
  },
  "niort": {
    "page": "https://commons.wikimedia.org/wiki/File:Donjon_de_Niort_HDR.jpg",
    "auteur": "Dominic Nelson",
    "licence": "CC BY-SA 4.0"
  },
  "cherbourg": {
    "page": "https://commons.wikimedia.org/wiki/File:Th%C3%A9atre_%C3%A0_l%27italienne_de_Cherbourg,_La_fontaine_Mouchel,_Place_du_G%C3%A9n%C3%A9ral_De_Gaulle,_Cherbourg,_Lower_Normandy,_France_-_panoramio.jpg",
    "auteur": "M.Strīķis",
    "licence": "CC BY-SA 3.0"
  },
  "macon": {
    "page": "https://commons.wikimedia.org/wiki/File:Macon_-_Pont_Saint-Laurent_3.JPG",
    "auteur": "photography taken by Christophe.Finot",
    "licence": "CC BY-SA 3.0"
  },
  "bourges": {
    "page": "https://commons.wikimedia.org/wiki/File:Bourges_-_Cath%C3%A9drale_Saint-%C3%89tienne_-_Ext%C3%A9rieur_-_07.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "morzine": {
    "page": "https://commons.wikimedia.org/wiki/File:Morzine_-_Avoriaz_-_Panorama_-_2025-10-11_22-49-35_001.jpg",
    "auteur": "Terragio67",
    "licence": "CC BY-SA 4.0"
  },
  "la-teste-de-buch": {
    "page": "https://commons.wikimedia.org/wiki/File:Dune_du_Pilat_-_Atlantique.jpg",
    "auteur": "Jörg Braukmann",
    "licence": "CC BY-SA 4.0"
  },
  "brive-la-gaillarde": {
    "page": "https://commons.wikimedia.org/wiki/File:Carrefour_Express_Brive.JPG",
    "auteur": "Snoopy 31",
    "licence": "CC BY-SA 4.0"
  },
  "epinal": {
    "page": "https://commons.wikimedia.org/wiki/File:Epinal_Place_des_Vosges.jpg",
    "auteur": "Clément293",
    "licence": "CC BY-SA 4.0"
  },
  "saint-brieuc": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint-Brieuc_-_Port_du_L%C3%A9gu%C3%A9_(vue_du_Pont_de_Pierre).jpg",
    "auteur": "Kev22",
    "licence": "CC BY-SA 4.0"
  },
  "uzes": {
    "page": "https://commons.wikimedia.org/wiki/File:Uz%C3%A8s-Place_aux_Herbes-20140501.jpg",
    "auteur": "Daniel Villafruela.",
    "licence": "CC BY-SA 3.0"
  },
  "fecamp": {
    "page": "https://commons.wikimedia.org/wiki/File:Vue_port_F%C3%A9camp.JPG",
    "auteur": "Giogo",
    "licence": "CC BY-SA 3.0"
  },
  "propriano": {
    "page": "https://commons.wikimedia.org/wiki/File:Propriano_1a.jpg",
    "auteur": "Markus3 (Marc ROUSSEL)",
    "licence": "CC BY-SA 2.5"
  },
  "saint-germain-en-laye": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint-Germain-en-Laye_(78)_Ch%C3%A2teau_Vieux_729.jpg",
    "auteur": "GFreihalter",
    "licence": "CC BY-SA 4.0"
  },
  "montelimar": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_des_Adh%C3%A9mar,_Mont%C3%A9limar,_Dr%C3%B4me,_France_02.jpg",
    "auteur": "Celeda",
    "licence": "CC BY-SA 4.0"
  },
  "bayeux": {
    "page": "https://commons.wikimedia.org/wiki/File:La_cath%C3%A9drale_Notre-Dame_de_Bayeux_vue_depuis_les_bords_de_l%27Aure.jpg",
    "auteur": "ChBougui",
    "licence": "CC BY-SA 4.0"
  },
  "calais": {
    "page": "https://commons.wikimedia.org/wiki/File:Phare_de_Calais,_October,_2016.jpg",
    "auteur": "Alexey Komarov",
    "licence": "CC BY-SA 4.0"
  },
  "tignes": {
    "page": "https://commons.wikimedia.org/wiki/File:Lac_de_Tignes_et_Tignes-Le_Lac_en_soir%C3%A9e_(juillet_2022).JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 4.0"
  },
  "auxerre": {
    "page": "https://commons.wikimedia.org/wiki/File:Vue_d%27Auxerre_et_de_l%27Yonne_en_2019.jpg",
    "auteur": "Wikipedia",
    "licence": "CC BY-SA 4.0"
  },
  "villeneuve-loubet": {
    "page": "https://commons.wikimedia.org/wiki/File:Villeneuve-Loubet_-_Marina-Baie-des-Anges_-_Entre_mer_et_montagne.JPG",
    "auteur": "MOSSOT",
    "licence": "CC BY-SA 3.0"
  },
  "belfort": {
    "page": "https://commons.wikimedia.org/wiki/File:LionDeBelfort.jpg",
    "auteur": "Nicolas Sanchez (photograph) of sculpture by Frederic Auguste Bartholdi (died 19",
    "licence": "Public domain"
  },
  "valenciennes": {
    "page": "https://commons.wikimedia.org/wiki/File:Valenciennes-place_d%27armes.jpg",
    "auteur": "R59",
    "licence": "CC BY-SA 3.0"
  },
  "orange": {
    "page": "https://commons.wikimedia.org/wiki/File:Vaucluse_Orange_Arc_De_Triomphe_-_panoramio.jpg",
    "auteur": "rene boulay",
    "licence": "CC BY-SA 3.0"
  },
  "chalons-en-champagne": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2lons-en-Champagne_(51)_(H%C3%B4tel_de_Ville_907.jpg",
    "auteur": "GFreihalter",
    "licence": "CC BY-SA 4.0"
  },
  "charleville-mezieres": {
    "page": "https://commons.wikimedia.org/wiki/File:Charleville-M%C3%A9zi%C3%A8res,_Place_Ducale_--_2017_--_4866.jpg",
    "auteur": "Dietmar Rabich",
    "licence": "CC BY-SA 4.0"
  },
  "saint-gervais-les-bains": {
    "page": "https://commons.wikimedia.org/wiki/File:%C3%89glise_Saint-Gervais-Saint-Protais_@_Village_@_Saint-Gervais-les-Bains_(50926992426).jpg",
    "auteur": "Guilhem Vellut from Annecy, France",
    "licence": "CC BY 2.0"
  },
  "mandelieu-la-napoule": {
    "page": "https://commons.wikimedia.org/wiki/File:Chateau_De_La_Napoule_-_Mandelieu_la_Napoule_-2025-05-01-_P1772917.jpg",
    "auteur": "Yves Tennevin",
    "licence": "CC BY 4.0"
  },
  "sanary-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Sanary-sur-Mer.jpg",
    "auteur": "Tobi 87",
    "licence": "CC BY-SA 3.0"
  },
  "amboise": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_d%27Amboise_from_below.JPG",
    "auteur": "Martin Falbisoner",
    "licence": "CC BY-SA 3.0"
  },
  "la-clusaz": {
    "page": "https://commons.wikimedia.org/wiki/File:Village_@_La_Clusaz_(15370879825).jpg",
    "auteur": "Guilhem Vellut from Annecy, France",
    "licence": "CC BY 2.0"
  },
  "les-gets": {
    "page": "https://commons.wikimedia.org/wiki/File:Les_Gets_au_niveau_des_Perri%C3%A8res_en_automne_(octobre_2021).JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 4.0"
  },
  "serris": {
    "page": "https://commons.wikimedia.org/wiki/File:Place_Toscane_-_Serris_(FR77)_-_2025-10-13_-_1.jpg",
    "auteur": "Chabe01",
    "licence": "CC BY-SA 4.0"
  },
  "saint-denis": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint-Denis_Basilique_Saint-Denis_Fassade_3.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "l-ile-d-yeu": {
    "page": "https://commons.wikimedia.org/wiki/File:Port_de_la_Meule_-_%C3%AEle_d%27Yeu.jpg",
    "auteur": "Pinpin",
    "licence": "CC BY-SA 3.0"
  },
  "le-lavandou": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_Lavandou_-_Plage_d%27Aiguebelle_-_Depuis_la_partie_est.jpg",
    "auteur": "Romainbehar",
    "licence": "CC0"
  },
  "la-grande-motte": {
    "page": "https://commons.wikimedia.org/wiki/File:2007_La_Grande_Motte.jpg",
    "auteur": "Goelette Cardabela",
    "licence": "CC BY-SA 4.0"
  },
  "canet-en-roussillon": {
    "page": "https://commons.wikimedia.org/wiki/File:Canet-Plage_-_Vue_a%C3%A9rienne_1.jpg",
    "auteur": "Photographe anonyme pour Ville de Canet-en-Roussillon",
    "licence": "CC BY-SA 4.0"
  },
  "cauterets": {
    "page": "https://commons.wikimedia.org/wiki/File:Cauterets_65_Gave_2014.jpg",
    "auteur": "JLPC",
    "licence": "CC BY-SA 3.0"
  },
  "compiegne": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Compi%C3%A8gne,_au_jardin.jpg",
    "auteur": "Vifdor",
    "licence": "CC BY-SA 3.0"
  },
  "mimizan": {
    "page": "https://commons.wikimedia.org/wiki/File:Mimizan1.jpg",
    "auteur": "Jibi44",
    "licence": "CC BY-SA 3.0"
  },
  "saint-quay-portrieux": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_Moulin_Saint-Michel,_St._Quay-Portrieux_03.jpg",
    "auteur": "JensKunstfreund",
    "licence": "CC BY 4.0"
  },
  "lens": {
    "page": "https://commons.wikimedia.org/wiki/File:Lens_-_Gare_de_Lens_(13).JPG",
    "auteur": "Jérémy-Günther-Heinz Jähnick",
    "licence": "CC BY-SA 3.0"
  },
  "saint-paul-de-vence": {
    "page": "https://commons.wikimedia.org/wiki/File:Vue_du_village_de_Saint-Paul-de-Vence_depuis_la_route_de_La_Colle.jpg",
    "auteur": "Jpchevreau",
    "licence": "CC BY-SA 4.0"
  },
  "chessy": {
    "page": "https://commons.wikimedia.org/wiki/File:Gare_de_Marne-la-Vall%C3%A9e_-_Chessy_(2026-08-02)-14.jpg",
    "auteur": "Sneeuwvlakte",
    "licence": "CC BY-SA 4.0"
  },
  "grimaud": {
    "page": "https://commons.wikimedia.org/wiki/File:Port_Grimaud_-_panoramio_(21).jpg",
    "auteur": "Patrick F",
    "licence": "CC BY-SA 3.0"
  },
  "le-grau-du-roi": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_Grau-du-Roi_-_Port_-_03.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "bormes-les-mimosas": {
    "page": "https://commons.wikimedia.org/wiki/File:Bormes_les_Mimosas_-_2019_panoramio.jpg",
    "auteur": "Spielvogel",
    "licence": "CC BY-SA 4.0"
  },
  "roquebrune-cap-martin": {
    "page": "https://commons.wikimedia.org/wiki/File:Roquebrune_2026.jpg",
    "auteur": "Pierrette13",
    "licence": "CC0"
  },
  "la-seyne-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Vue_sur_La_Seyne-sur-Mer_depuis_les_Sablettes.JPG",
    "auteur": "Florian Fèvre",
    "licence": "CC BY-SA 4.0"
  },
  "chalon-sur-saone": {
    "page": "https://commons.wikimedia.org/wiki/File:Chalon-sur-Sa%C3%B4ne_-_Place_Saint-Vincent_-_03.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "beauvais": {
    "page": "https://commons.wikimedia.org/wiki/File:Beauvais_Cathedral_Exterior_1,_Picardy,_France_-_Diliff.jpg",
    "auteur": "Diliff",
    "licence": "CC BY-SA 3.0"
  },
  "courbevoie": {
    "page": "https://commons.wikimedia.org/wiki/File:P%C3%A9niche,_pont_de_Courbevoie.jpg",
    "auteur": "PA",
    "licence": "CC BY-SA 4.0"
  },
  "saintes": {
    "page": "https://commons.wikimedia.org/wiki/File:Arc_de_Germanicus_(Saintes,_France,_2015)_05.jpg",
    "auteur": "Norbert Nagel",
    "licence": "CC BY-SA 4.0"
  },
  "saint-gilles-croix-de-vie": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint-Gilles-Croix-de-Vie-port-soir.jpg",
    "auteur": "Rundvald",
    "licence": "Public domain"
  },
  "roquebrune-sur-argens": {
    "page": "https://commons.wikimedia.org/wiki/File:Chapelle_St_Pierre_%C3%A0_Roquebrune_sur_Argens_-_9.jpg",
    "auteur": "Jouandomy",
    "licence": "CC BY-SA 3.0"
  },
  "six-fours-les-plages": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_village_du_Brusc.JPG",
    "auteur": "Flobio83",
    "licence": "Public domain"
  },
  "martigues": {
    "page": "https://commons.wikimedia.org/wiki/File:Martigues_-_Miroir_aux_Oiseaux.jpg",
    "auteur": "Benjamin Smith",
    "licence": "CC BY-SA 4.0"
  },
  "nevers": {
    "page": "https://commons.wikimedia.org/wiki/File:F06.Nevers.Palais_Ducal.1161.JPG",
    "auteur": "Jochen Jahnke 14:40, 16. Mär. 2008 (CET)",
    "licence": "CC BY-SA 3.0"
  },
  "levallois-perret": {
    "page": "https://commons.wikimedia.org/wiki/File:H%C3%B4tel_Ville_-_Levallois-Perret_(FR92)_-_2023-07-06_-_2.jpg",
    "auteur": "Chabe01",
    "licence": "CC BY-SA 4.0"
  },
  "saint-quentin": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint-Quentin_H%C3%B4tel_de_Ville_2.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "saint-cyr-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint-Cyr-sur-Mer_bay.jpg",
    "auteur": "Gortyna",
    "licence": "CC BY-SA 4.0"
  },
  "alpe-d-huez": {
    "page": "https://commons.wikimedia.org/wiki/File:Ski_lift_stations_at_Les_Jeux_2100,_Huez,_2026.jpg",
    "auteur": "DimiTalen",
    "licence": "CC0"
  },
  "dole": {
    "page": "https://commons.wikimedia.org/wiki/File:Dole_canal_du_rh%C3%B4ne_au_rhin.JPG",
    "auteur": "G CHP",
    "licence": "CC BY-SA 2.5"
  },
  "laruns": {
    "page": "https://commons.wikimedia.org/wiki/File:Lac_d%27Artouste_20060812a.jpg",
    "auteur": "Tigerente",
    "licence": "CC BY 4.0"
  },
  "orleans": {
    "page": "https://commons.wikimedia.org/wiki/File:Orl%C3%A9ans_Cath%C3%A9drale_Sainte-Croix_Fassade_07.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "cavalaire-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Bird%27s_eye_view_of_Cavalaire-sur-Mer,_France_(51695871470).jpg",
    "auteur": "dronepicr",
    "licence": "CC BY 2.0"
  },
  "villefranche-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Villefranche_Sur_Mer.jpg",
    "auteur": "Shaunwiltshire",
    "licence": "CC BY-SA 3.0"
  },
  "arras": {
    "page": "https://commons.wikimedia.org/wiki/File:Arras_Grand_Place_55-67.jpg",
    "auteur": "JiriMatejicek",
    "licence": "CC BY-SA 3.0"
  },
  "la-tranche-sur-mer": {
    "page": "https://commons.wikimedia.org/wiki/File:Plage_centrale_de_la_Tranche-sur-Mer_2.jpg",
    "auteur": "Minou85",
    "licence": "CC BY-SA 3.0"
  },
  "vars": {
    "page": "https://commons.wikimedia.org/wiki/File:Vars.JPG",
    "auteur": "Burenunoie",
    "licence": "CC BY-SA 3.0"
  },
  "la-croix-valmer": {
    "page": "https://commons.wikimedia.org/wiki/File:Aerial_view_of_Gigaro_Beach_in_La_Croix-Valmer,_France_(52723801211).jpg",
    "auteur": "dronepicr",
    "licence": "CC BY 2.0"
  },
  "apt": {
    "page": "https://commons.wikimedia.org/wiki/File:Apt_library.jpg",
    "auteur": "MartinD",
    "licence": "CC BY-SA 4.0"
  },
  "colomiers": {
    "page": "https://commons.wikimedia.org/wiki/File:Colomiers_-_Ancienne_mairie.jpg",
    "auteur": "FHd",
    "licence": "CC BY-SA 4.0"
  },
  "saint-laurent-du-var": {
    "page": "https://commons.wikimedia.org/wiki/File:Cap_3000_seen_in_December_2016.jpg",
    "auteur": "Olivier Cleynen",
    "licence": "CC BY 4.0"
  },
  "bonifacio": {
    "page": "https://commons.wikimedia.org/wiki/File:Corsica_Lucciana_Bonifacio_citadelle_port_de_plaisance.jpg",
    "auteur": "Isiwal",
    "licence": "CC BY-SA 3.0"
  },
  "saint-florent": {
    "page": "https://commons.wikimedia.org/wiki/File:Port_-_Saint_Florent_(1).jpg",
    "auteur": "Ruthven",
    "licence": "CC0"
  },
  "ile-rousse": {
    "page": "https://commons.wikimedia.org/wiki/File:Plage_Marinella_-_L%27%C3%8Ele-Rousse_(FR2B)_-_2021-09-05_-_5.jpg",
    "auteur": "Chabe01",
    "licence": "CC BY-SA 4.0"
  },
  "corte": {
    "page": "https://commons.wikimedia.org/wiki/File:Citadelle_de_Corte_2017-06-29.jpg",
    "auteur": "Sebastien",
    "licence": "CC BY-SA 4.0"
  },
  "gordes": {
    "page": "https://commons.wikimedia.org/wiki/File:Gordes_with_cirrus.jpg",
    "auteur": "Astronautilus",
    "licence": "CC BY 2.0"
  },
  "mougins": {
    "page": "https://commons.wikimedia.org/wiki/File:Mougins_village_(06).JPG",
    "auteur": "Rinaldi",
    "licence": "CC BY-SA 3.0"
  },
  "beausoleil": {
    "page": "https://commons.wikimedia.org/wiki/File:Camp_Ligure_Mont_des_Mules.jpg",
    "auteur": "EricDur06",
    "licence": "CC BY-SA 4.0"
  },
  "le-barcares": {
    "page": "https://commons.wikimedia.org/wiki/File:%22Lydia%22_(vue_avant_droite)_-_Le_Barcar%C3%A8s,_2018.jpg",
    "auteur": "Anthony Levrot",
    "licence": "CC BY-SA 4.0"
  },
  "sallanches": {
    "page": "https://commons.wikimedia.org/wiki/File:Mont_Blanc_@_Sallanches.jpg",
    "auteur": "Rémih",
    "licence": "CC BY-SA 4.0"
  },
  "modane": {
    "page": "https://commons.wikimedia.org/wiki/File:Punta_Bagna.jpg",
    "auteur": "Original uploader was Vendenesse at fr.wikipedia",
    "licence": "CC BY-SA 2.0 fr"
  },
  "courchevel": {
    "page": "https://commons.wikimedia.org/wiki/File:Courchevel_1850_le_15_d%C3%A9cembre_2019.JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 4.0"
  },
  "val-d-isere": {
    "page": "https://commons.wikimedia.org/wiki/File:Val_d%27Isere_vue_aerienne.jpg",
    "auteur": "Mmaconta",
    "licence": "CC BY-SA 4.0"
  },
  "la-plagne": {
    "page": "https://commons.wikimedia.org/wiki/File:2017.01.22.-09-Paradiski-La_Plagne-Plagne_Aime_2000--Plagne_Centre.jpg",
    "auteur": "Andreas Eichler",
    "licence": "CC BY-SA 4.0"
  },
  "chatel": {
    "page": "https://commons.wikimedia.org/wiki/File:Rive_est_du_lac_de_Vonnes_%C3%A0_Ch%C3%A2tel_(automne_2021).JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 4.0"
  },
  "les-contamines-montjoie": {
    "page": "https://commons.wikimedia.org/wiki/File:00_Les-Contamines-Montjoie_-_village.jpg",
    "auteur": "Jean-Pol GRANDMONT",
    "licence": "CC BY 3.0"
  },
  "cancale": {
    "page": "https://commons.wikimedia.org/wiki/File:Cancale_-_Le_port_de_la_Houle_28.jpg",
    "auteur": "Renhour48",
    "licence": "CC0"
  },
  "ares": {
    "page": "https://commons.wikimedia.org/wiki/File:Bassin_d%27arcachon_%C3%A0_Ar%C3%A8s_-_2017s.jpg",
    "auteur": "Nataloche",
    "licence": "CC BY-SA 4.0"
  },
  "lorgues": {
    "page": "https://commons.wikimedia.org/wiki/File:Lorgues_-_%C3%A9glise.JPG",
    "auteur": "Marianne Casamance",
    "licence": "CC BY-SA 4.0"
  },
  "zonza": {
    "page": "https://commons.wikimedia.org/wiki/File:Zonza_-_Aiguilles_Bavella.jpg",
    "auteur": "Philippe Dollé",
    "licence": "CC BY 2.5"
  },
  "chatellerault": {
    "page": "https://commons.wikimedia.org/wiki/File:Ch%C3%A2telerault_-_Pont_Henri_IV_-1.JPG",
    "auteur": "MOSSOT",
    "licence": "CC BY-SA 3.0"
  },
  "besancon": {
    "page": "https://commons.wikimedia.org/wiki/File:Besan%C3%A7on_(Doubs)_-_Citadelle_-_Vue_sur_le_Doubs_(explore_03-05-22)_-_Flickr_-_Morio60.jpg",
    "auteur": "Patrick from Compiègne, France",
    "licence": "CC BY-SA 2.0"
  },
  "toulon": {
    "page": "https://commons.wikimedia.org/wiki/File:R%C3%A9gion_de_Toulon.JPG",
    "auteur": "Technob105",
    "licence": "CC BY-SA 3.0"
  },
  "saint-etienne": {
    "page": "https://commons.wikimedia.org/wiki/File:Saint_%C3%89tienne-Place_Jean_Jaur%C3%A8s-2010_01_17-Perspective.jpg",
    "auteur": "Daniel VILLAFRUELA.",
    "licence": "CC BY-SA 3.0"
  },
  "mulhouse": {
    "page": "https://commons.wikimedia.org/wiki/File:Place_de_la_r%C3%A9union,_Mulhouse_-_Renaissance_houses.jpg",
    "auteur": "Pieter Smits from La Forge, France",
    "licence": "CC BY 2.0"
  },
  "narbonne": {
    "page": "https://commons.wikimedia.org/wiki/File:Narbonne_Cathedrale_Saint_Just_et_Saint_Pasteur.jpg",
    "auteur": "Benh LIEU SONG",
    "licence": "CC BY-SA 3.0"
  },
  "bastia": {
    "page": "https://commons.wikimedia.org/wiki/File:Panorama_-_Vieux_port_(Bastia).jpg",
    "auteur": "Gzen92",
    "licence": "CC BY-SA 4.0"
  },
  "beaune": {
    "page": "https://commons.wikimedia.org/wiki/File:Hospices_de_Beaune_0100_17.jpg",
    "auteur": "FrDr",
    "licence": "CC BY-SA 4.0"
  },
  "berlin": {
    "page": "https://commons.wikimedia.org/wiki/File:Berlin_Mitte_June_2023_01.jpg",
    "auteur": "ArildV",
    "licence": "CC BY-SA 4.0"
  },
  "bruxelles": {
    "page": "https://commons.wikimedia.org/wiki/File:Grand-Place,_Brussels_-_panorama,_June_2018.jpg",
    "auteur": "Celuici",
    "licence": "CC BY-SA 4.0"
  },
  "chambery": {
    "page": "https://commons.wikimedia.org/wiki/File:Panorama_Chamb%C3%A9ry_-_Rotonde_%2B_TGV.JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 3.0"
  },
  "dinard": {
    "page": "https://commons.wikimedia.org/wiki/File:Dinard_Beach_Panorama,_Brittany,_France_-_July_2011.jpg",
    "auteur": "Diliff",
    "licence": "CC BY-SA 3.0"
  },
  "epernay": {
    "page": "https://commons.wikimedia.org/wiki/File:%C3%89pernay,_h%C3%B4tel_de_ville_(01).jpg",
    "auteur": "",
    "licence": "Public domain"
  },
  "florence": {
    "page": "https://commons.wikimedia.org/wiki/File:Ponte_Vecchio_at_dusk_1.JPG",
    "auteur": "Martin Falbisoner",
    "licence": "CC BY-SA 3.0"
  },
  "funchal": {
    "page": "https://commons.wikimedia.org/wiki/File:Funchal,_Jardim_Bot%C3%A2nico_da_Madeira_(View_of_Funchal_from_Jardim_Bot%C3%A2nico).jpg",
    "auteur": "Dr. Thomas Liptak",
    "licence": "CC BY-SA 4.0"
  },
  "grenoble": {
    "page": "https://commons.wikimedia.org/wiki/File:GrenobleVuDeLaBastille-Ouest.jpg",
    "auteur": "Donsez",
    "licence": "CC BY-SA 3.0"
  },
  "honfleur": {
    "page": "https://commons.wikimedia.org/wiki/File:Honfleur_panorama_at_night.jpg",
    "auteur": "Andrés Nieto Porras",
    "licence": "CC BY-SA 2.0"
  },
  "la-baule": {
    "page": "https://commons.wikimedia.org/wiki/File:Plage_Baule_-_La_Baule-Escoublac_(FR44)_-_2022-09-17_-_3.jpg",
    "auteur": "Chabe01",
    "licence": "CC BY-SA 4.0"
  },
  "la-rochelle": {
    "page": "https://commons.wikimedia.org/wiki/File:Entrance_La_Rochelle_old_harbor.jpg",
    "auteur": "Jebulon",
    "licence": "CC0"
  },
  "le-mans": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_Mans_-_Cite_Plantagenet_01.jpg",
    "auteur": "Selbymay",
    "licence": "CC BY-SA 3.0"
  },
  "le-touquet": {
    "page": "https://commons.wikimedia.org/wiki/File:%C3%89glise_Sainte-Jeanne-d%27Arc_(Le_Touquet-Paris-Plage).jpg",
    "auteur": "Gzen92",
    "licence": "CC BY-SA 4.0"
  },
  "les-sables-d-olonne": {
    "page": "https://commons.wikimedia.org/wiki/File:Gare_des_Sables_d%27Olonne_(a%C3%A9rien_2010).JPG",
    "auteur": "Florian Pépellin",
    "licence": "CC BY-SA 3.0"
  },
  "lisbonne": {
    "page": "https://commons.wikimedia.org/wiki/File:Convento_do_Carmo_-_Lisbon_-_Portugal_-_02.jpg",
    "auteur": "NorbertNagel",
    "licence": "CC BY-SA 4.0"
  },
  "madrid": {
    "page": "https://commons.wikimedia.org/wiki/File:Palacio_de_Comunicaciones_-_47.jpg",
    "auteur": "Carlos Delgado",
    "licence": "CC BY-SA 3.0"
  },
  "metz": {
    "page": "https://commons.wikimedia.org/wiki/File:20201017_Porte_des_Allemands_Metz_03.jpg",
    "auteur": "Flocci Nivis",
    "licence": "CC BY 4.0"
  },
  "munich": {
    "page": "https://commons.wikimedia.org/wiki/File:Nymphenburger_Schloss_at_sunset.JPG",
    "auteur": "Martin Falbisoner",
    "licence": "CC BY-SA 3.0"
  },
  "nancy": {
    "page": "https://commons.wikimedia.org/wiki/File:Nancy_Porte_Here_BW_2015-07-18_13-45-47.jpg",
    "auteur": "Berthold Werner",
    "licence": "CC BY-SA 3.0"
  },
  "pau": {
    "page": "https://commons.wikimedia.org/wiki/File:Contrebas_du_boulevard_des_Pyr%C3%A9n%C3%A9es_(Pau).jpg",
    "auteur": "Ludo29880",
    "licence": "CC BY-SA 2.0"
  },
  "perpignan": {
    "page": "https://commons.wikimedia.org/wiki/File:Place_de_la_R%C3%A9publique_Pano_2.jpg",
    "auteur": "Christophe Marcheux",
    "licence": "CC BY-SA 3.0"
  },
  "poitiers": {
    "page": "https://commons.wikimedia.org/wiki/File:Poitiers_ND_Tympan_2012.jpg",
    "auteur": "",
    "licence": "CC BY-SA 3.0"
  },
  "porto": {
    "page": "https://commons.wikimedia.org/wiki/File:Douro_River_banks_with_Porto_Cathedral_in_the_background_in_Porto,_Portugal.jpg",
    "auteur": "ArielSL98",
    "licence": "CC BY-SA 4.0"
  },
  "quimper": {
    "page": "https://commons.wikimedia.org/wiki/File:Cath%C3%A9drale_Saint-Corentin_@_Rue_K%C3%A9r%C3%A9on_Quimper_01.jpg",
    "auteur": "Rémih",
    "licence": "CC BY-SA 4.0"
  },
  "meaux": {
    "page": "https://commons.wikimedia.org/wiki/File:Marne_vue_depuis_quai_Grande_%C3%8Ele_Meaux_3.jpg",
    "auteur": "Chabe01",
    "licence": "CC BY-SA 4.0"
  },
  "amiens": {
    "page": "https://commons.wikimedia.org/wiki/File:Amiens_quartier_de_saint_leu_(Et%C3%A92017)_(7).jpg",
    "auteur": "PIERRE ANDRE LECLERCQ",
    "licence": "CC BY-SA 4.0"
  },
  "roanne": {
    "page": "https://commons.wikimedia.org/wiki/File:Le_Port_de_Roanne_(1).jpg",
    "auteur": "arneonreloi",
    "licence": "CC BY-SA 3.0"
  },
  "rome": {
    "page": "https://commons.wikimedia.org/wiki/File:Forum_romanum_6k_(5760x2097).jpg",
    "auteur": "BeBo86",
    "licence": "CC BY-SA 3.0"
  },
  "sete": {
    "page": "https://commons.wikimedia.org/wiki/File:Sete_pano_port.jpg",
    "auteur": "Velvet",
    "licence": "CC BY-SA 3.0"
  },
  "seville": {
    "page": "https://commons.wikimedia.org/wiki/File:Plaza_de_Espa%C3%B1a_-_Seville,_Spain_-_DSC07654.JPG",
    "auteur": "Daderot",
    "licence": "CC0"
  },
  "tours": {
    "page": "https://commons.wikimedia.org/wiki/File:Tours_Place_Plumereau_1.jpg",
    "auteur": "Zairon",
    "licence": "CC BY-SA 4.0"
  },
  "troyes": {
    "page": "https://commons.wikimedia.org/wiki/File:Troyes_rue_Emile_Zola_maisons_pans_de_bois.jpg",
    "auteur": "Myrabella",
    "licence": "CC BY-SA 4.0"
  },
  "valence": {
    "page": "https://commons.wikimedia.org/wiki/File:Hemispheric_Twilight_-_Valencia,_Spain_-_Jan_2007.jpg",
    "auteur": "Diliff",
    "licence": "CC BY-SA 3.0"
  },
  "vienne": {
    "page": "https://commons.wikimedia.org/wiki/File:Palacio_Belvedere,_Viena,_Austria,_2020-02-01,_DD_93-95_HDR.jpg",
    "auteur": "Diego Delso",
    "licence": "CC BY-SA 4.0"
  }
}


/** La ville a-t-elle une photo (Pexels ou Commons) ? */
export const aPhoto = slug => !!(PHOTOS_VILLES[slug] || PHOTOS_COMMONS[slug])

const escC = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
function licenceUrl(l) {
  const m = String(l).match(/^CC (BY(?:-SA)?) ([0-9.]+)/i)
  if (m) return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/`
  if (/^CC0/i.test(l)) return 'https://creativecommons.org/publicdomain/zero/1.0/'
  return null
}
/** Crédit HTML d'une photo : « Pexels » ou « Auteur, CC BY-SA 4.0, Wikimedia Commons » */
export function creditPhoto(slug) {
  if (PHOTOS_VILLES[slug]) return `<a href="https://www.pexels.com/photo/${PHOTOS_VILLES[slug]}/" target="_blank" rel="noopener">Pexels</a>`
  const c = PHOTOS_COMMONS[slug]
  if (!c) return ''
  const lu = licenceUrl(c.licence)
  return `${c.auteur ? `${escC(c.auteur)}, ` : ''}${lu ? `<a href="${lu}" target="_blank" rel="noopener">${escC(c.licence)}</a>` : escC(c.licence)}, <a href="${escC(c.page)}" target="_blank" rel="noopener">Wikimedia Commons</a>`
}
