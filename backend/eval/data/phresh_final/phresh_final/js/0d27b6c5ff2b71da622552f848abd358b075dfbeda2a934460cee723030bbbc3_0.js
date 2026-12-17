var currentPageUrl = '/support/email/rcn-webmail/';
	var baseSiteUrl = 'https://www.astound.com';
	
	var showHeaderFooter = '';
	
	var allRegionZips = [];
	var leadFormZips = '';
	var isRegionPage = false;
	var excludedMarkets = '';
	var pageMarket = '';
	var forceShopEntry = false;
	var disableMarketRedirect = false;

	function forceCheckForServiceModal( view = false ) {
		
		var geoAddress = getCookie('geo_address');
		var geoRegion = getCookie('geo_region');
		var serviceableAddress = getCookie('serviceable');
		var forcePopCFS = false; // IF NO GEO ADDRESS EXISTS OR THE GEO REGION DOESN'T MATCH THE PAGE REGION - FORCE POP CFS

		if (geoAddress == '' || geoAddress == null || geoAddress == 'default' ) {
			forcePopCFS = true;
		} // IF WE DON'T HAVE A SERVICEABLE ADDRESS - FORCE POP CFS

		if ( view && view == 'shop' ) {
			if ( geoRegion != pageMarket ) {
				forcePopCFS = true;
			}
		}

		if (serviceableAddress != 'true' || serviceableAddress == null) {
			forcePopCFS = true;
		}

		if (forcePopCFS == true) {
			$('article, #modal_cfs').attr('force-cfs', 'true');
			$('#modal_cfs .close-button').css('display', 'none');
			$('#modal_cfs').modal({
				backdrop: 'static',
				keyboard: false
			}); //$('#modal_cfs #cfs-region-tab').css('visibility', 'hidden');

			$('#cfs-address-tab').tab('show');
			$("#modal_cfs").modal("show"); // FORCE ADDRESS LOOKUP

			$('#cfs-region').removeClass('active show');
			$('#cfs-address').addClass('active show');
		}

    }
	
		var eMax = true;
	var eMaps = true;
	
					
					var zips = '94002,94005,94010,94011,94014,94015,94016,94017,94018,94019,94020,94021,94022,94023,94024,94025,94026,94027,94028,94030,94035,94037,94038,94039,94040,94041,94042,94043,94044,94060,94061,94062,94063,94064,94065,94066,94070,94074,94080,94083,94085,94086,94087,94088,94089,94102,94103,94104,94105,94107,94108,94109,94110,94111,94112,94114,94115,94116,94117,94118,94119,94120,94121,94122,94123,94124,94125,94126,94127,94128,94129,94130,94131,94132,94133,94134,94137,94139,94140,94141,94142,94143,94144,94145,94146,94147,94151,94158,94159,94160,94161,94163,94164,94172,94177,94188,94203,94204,94205,94206,94207,94208,94209,94211,94229,94230,94232,94234,94235,94236,94237,94239,94240,94244,94245,94247,94248,94249,94250,94252,94254,94256,94257,94258,94259,94261,94262,94263,94267,94268,94269,94271,94273,94274,94277,94278,94279,94280,94282,94283,94284,94285,94287,94288,94289,94290,94291,94293,94294,94295,94296,94297,94298,94299,94301,94302,94303,94304,94305,94306,94309,94401,94402,94403,94404,94497,94501,94502,94503,94505,94506,94507,94508,94509,94510,94511,94512,94513,94514,94515,94516,94517,94518,94519,94520,94521,94522,94523,94524,94525,94526,94527,94528,94529,94530,94531,94533,94534,94535,94536,94537,94538,94539,94540,94541,94542,94543,94544,94545,94546,94547,94548,94549,94550,94551,94552,94553,94555,94556,94557,94558,94559,94560,94561,94562,94563,94564,94565,94566,94567,94568,94569,94570,94571,94572,94573,94574,94575,94576,94577,94578,94579,94580,94581,94582,94583,94585,94586,94587,94588,94589,94590,94591,94592,94595,94596,94597,94598,94599,94601,94602,94603,94604,94605,94606,94607,94608,94609,94610,94611,94612,94613,94614,94615,94617,94618,94619,94620,94621,94622,94623,94624,94649,94659,94660,94661,94662,94666,94701,94702,94703,94704,94705,94706,94707,94708,94709,94710,94712,94720,94801,94802,94803,94804,94805,94806,94807,94808,94820,94850,94901,94903,94904,94912,94913,94914,94915,94920,94922,94923,94924,94925,94926,94927,94928,94929,94930,94931,94933,94937,94938,94939,94940,94941,94942,94945,94946,94947,94948,94949,94950,94951,94952,94953,94954,94955,94956,94957,94960,94963,94964,94965,94966,94970,94971,94972,94973,94974,94975,94976,94977,94978,94979,94998,94999,95062,95060,95354,93455,95054,95350,95351,95355,93454,95020,95356,95119,95358,95366,95337,95037,95336,93436,95129';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'bay-area',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Bay Area, CA',
							channelLineup: '',
							boundSouthWestLat: '32.37114614',
							boundSouthWestLng: '-124.4230477',
							boundNorthEastLat: '42.03606799',
							boundNorthEastLng: '-114.028786',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'california',
							active: 'inactive',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'California',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '93448,93449,93433,93483,93445,93421,93475,93424,93401,93410,93408,93403,93406,93409,93444,93407,93405,93434,93402,93458,93420,93412,93456,93443,93442';
					var serviceableZips = '93433,93483,93442,93443,93446';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'central-coast',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Central Coast, CA',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '94518,94519,94520,94521';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'concord',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Concord, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '95542,95560';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'garberville',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Garberville, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '94553';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'martinez',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Martinez, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '95602,95603,95630,95648,95650,95658,95661,95663,95677,95765,95713,95746,96103';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'placer-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Placer County, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '94523';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'pleasant-hill',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Pleasant Hill, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '95603,95605,95608,95609,95610,95611,95612,95615,95616,95617,95618,95620,95621,95624,95625,95626,95628,95630,95632,95638,95639,95645,95648,95650,95652,95653,95655,95658,95659,95660,95661,95662,95663,95664,95668,95670,95671,95672,95673,95674,95676,95677,95678,95680,95682,95683,95686,95687,95690,95691,95693,95694,95695,95697,95698,95741,95742,95746,95747,95757,95758,95759,95762,95763,95765,95776,95798,95799,95811,95812,95813,95814,95815,95816,95817,95818,95819,95820,95821,95822,95823,95824,95825,95826,95827,95828,95829,95830,95831,95832,95833,95834,95835,95836,95837,95838,95840,95841,95842,95843,95851,95852,95853,95860,95864,95865,95866,95867,95894,95899,95602,95603,95663,95713';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'sacramento',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Sacramento, CA',
							channelLineup: '',
							boundSouthWestLat: '32.37114614',
							boundSouthWestLng: '-124.4230477',
							boundNorthEastLat: '42.03606799',
							boundNorthEastLng: '-114.028786',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '94102,94103,94105,94107,94108,94109,94110,94112,94114,94124,94127,94131,94132,94134,94010,94014,94015,94080,94401,94403,94061,94062,94063,94402';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'san-francisco',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'San Francisco, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '95620';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'solano-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Solano County, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '94595,94596,94597,94598';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'walnut-creek',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Walnut Creek, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '95605,95691,95694,95695,95776';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'yolo-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'california-parent',
							cfsLabel: 'Yolo County, CA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '60601,60602,60603,60604,60654,60606,60611,60661,60689,60610,60605,60674,60607,60701,60642,60616,60680,60690,60684,60668,60687,60694,60677,60688,60685,60673,60681,60697,60664,60678,60691,60699,60669,60696,60675,60670,60686,60693,60695,60614,60622,60612,60608,60657,60653,60647,60613,60624,60609,60623,60615,60618,60640,60651,60632,60644,60639,60625,60637,60621,60660,60641,60804,60636,60659,60303,60304,60302,60649,60629,60626,60301,60630,60645,60402,60619,60682,60707,60620,60130,60305,60712,60638,60202,60634,60646,60652,60499,60141,60546,60204,60706,60534,60153,60171,60656,60076,60456,60805,60208,60161,60155,60513,60203,60459,60201,60160,60077,60617,60501,60631,60104,60454,60165,60526,60628,60643,60176,60053,60655,60455,60714,60154,60131,60453,60525,60164,60091,60458,60162,60068,60029,60163,60415,60043,60457,60558,60803,46394,60827,60666,60633,60482,60018,60406,60019,60126,60465,60521,60093,60017,60025,60399,60105,60522,60523,60472,60106,46320,60480,60419,60463,60016,46327,60469,60082,60181,60445,60026,60514,46312,60022,60527,60559,60409,60426,60191,60464,60473,60428,60009,60062,60065,60056,60599,60101,60452,60148,60007,60143,60561,60462,60515,60070,46324,46325,60429,60476,60438,60005,46323,60516,46406,60137,60090,60430,60138,60478,60035,60157,60006,60477,60439,60139,46402,60425,60467,46321,60117,60015,60517,60422,46404,60040,60004,60037,60487,60173,60199,60196,46411,46401,60008,60532,60108,46322,60189,60172,60461,60411,60193,60168,60159,60187,60179,60089,60412,60069,46407,60188,60078,60038,60094,60055,60197,60128,60116,60132,60491,46408,60440,60194,46403,46319,60095,60443,60067,60195,60565,60540,60190,60045,60074,60133,60566,60567,60448,60169,46409,60475,46405,60484,60471,60563,46375,60441,60466,60446,60061,46311,60186,60662,60107,60120,60123,60124,60136,60418,60564,60185,60192,60555';
					var serviceableZips = '60007,60026,60053,60062,60076,60077,60106,60201,60202,60203,60208,60484,60601,60602,60603,60604,60605,60606,60607,60608,60609,60610,60611,60612,60613,60614,60615,60616,60617,60618,60619,60620,60622,60625,60626,60633,60639,60640,60642,60644,60645,60647,60653,60654,60656,60657,60659,60660,60641,60661,60662,60712';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'chicago',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'illinois',
							cfsLabel: 'Chicago, IL',
							channelLineup: '1',
							boundSouthWestLat: '40.67839279',
							boundSouthWestLng: '-89.3463468',
							boundNorthEastLat: '42.48866958',
							boundNorthEastLng: '-87.02751764',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '60617,60619,60620,60628,60629,60633,60636,60643,60649,60652,60655';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'chicity',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'illinois',
							cfsLabel: 'Chicago City, IL',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '46320,46323,46324,46327,46394,60004,60005,60008,60016,60018,60025,60026,60056,60067,60068,60070,60107,60120,60123,60124,60136,60137,60139,60173,60193,60194,60195,60409,60411,60418,60452,60464,60472,60473,60540,60563,60564,60565,60827';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'chicagoland',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'illinois',
							cfsLabel: 'Chicagoland, IL',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'skokie',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'illinois',
							cfsLabel: 'Skokie, IL',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '47708,47732,47735,47704,47730,47736,47740,47747,47705,47724,47702,47733,47734,47703,47721,47731,47706,47716,47701,47719,47728,47737,47750,47713,47722,47714,47710,47711,47715,47712,47720,47725,42402,47618,47629,42419,42420,42458,47610,42451,47630,47638,47639,42457,42406,47612,47613,47633,47620,47601,47647,42461,47648,47617,42452,47631,42334,47619,42462,47634,47654,42301,42444,47616,47683,42356,42377,47635,47665,47670,47637,62861,42322,47649,42455,47584,42304,47660,42437,62827,42302,47537,62867,62834';
					var serviceableZips = '47648,47601,47610,47620,47630,47708,47710,47711,47712,47713,47714,47715,47720,47725';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'evansville',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'indiana',
							cfsLabel: 'Evansville, IN',
							channelLineup: '1',
							boundSouthWestLat: '37.74622273',
							boundSouthWestLng: '-88.10355564',
							boundNorthEastLat: '38.28481911',
							boundNorthEastLng: '-87.20743442',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'nw-indiana',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'indiana',
							cfsLabel: 'NW Indiana',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '20701,20711,20724,20733,20751,20755,20758,20764,20765,20776,20778,20779,20794,21012,21032,21035,21037,21054,21056,21060,21061,21062,21076,21077,21090,21106,21108,21113,21114,21122,21123,21140,21144,21146,21225,21226,21240,21401,21402,21403,21404,21405,21409,21411,21412';
					var serviceableZips = '21108,21054,21113,21146,21144,21076,20724,21012,20711,20778,20751,21122,21090,21090,21061,20779,21226,21226,21226,20724,21226,21225,20794,21409,20758,21226,20701';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'maryland',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'maryland-parent',
							cfsLabel: 'Anne Arundel County, MD',
							channelLineup: '1',
							boundSouthWestLat: '38.70544656',
							boundSouthWestLng: '-76.84352379',
							boundNorthEastLat: '39.24671928',
							boundNorthEastLng: '-76.37935147',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'montgomery-county',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'maryland-parent',
							cfsLabel: 'Montgomery County, MD',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '02472,02471,02477,02458,02478,02460,02135,02138,02452,02456,02163,02140,02134,02453,02465,02495,02476,02454,02474,02446,02479,02144,02153,02467,02447,02466,02139,02238,02215,02468,02475,02459,02445,02461,02143,02451,02464,02145,02115,02156,02462,02120,02141,02155,02142,02133,02199,02130,02116,01890,02494,02421,02114,02119,02129,02108,02222,02118,02493,02203,02112,02137,02455,02117,02123,02217,02283,02241,02211,02201,02293,02196,02206,02297,02284,02204,02420,02111,02113,02109,02110,02132,02481,02121,02205,02457,02131,02149,02298,02210,02492,02125,01813,01815,01888,02148,02127,02150,01773,02126,02180,01801,02124,02187,02122,02482,01731,02128,02212,02136,02027,02176,02026,01805,01803,01778,02151,01730,02152,02186,02090,02171,01880,02030,01760,01906,02170,01866,01742,01867,02269,01865,02169,01905,01776,01821,02062,01887,01901,01910,02021,01903,01904,01704,01705,01703,01701,01822,01940,01908,01902,01770,01741,02184,02052,01862,02185,01754,02191,01889,01702,01864,02368,02032,01960,01720,01907,02081,02045,02188,01718,02189,01961,01876,01721,01970,02054,01775,01824,01745,01937,01971,02072,01949,02067,01746,02322,02343,01923,01945,01749,02190,01852,02043,01772,05501,01752,01810,01719,01851,02071,02044,02056,01460,02053,01812,01899,01853,01886,02018,01850,01748,02351,01863,02025,01854,01915,01845,02301,02304,02305,02303,02370,02035,01784,01983,02302,01843,02356,02357,01965,01984,01740,01451,01921,02060,02038,01840,01503,01826,01842,02055,01581,01841,01757,02382,02066,01532,01879,01936,02061,01885,01432,02334,01982,02093,02339,02375,01467,02048,01434,01844,01747,02019,01944,01568,02040,02379,02762,01523,01470,01471,02059,02070,02333,01833,01756,01510,01450,03076,01561,01827,01835,02341,02337,01929,01938,02051,01834,01505,01464,02358,01546,01969,01472,02761,01545,01536,01519,02763,01831,02327,02325,02766,02359,01534,03060,01832,02760,01560,01504,03079,02712,03051,01463,03062,02324,02350,01922,02047,01830,02050,02649,02767,03110,01104,01605,01606';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'boston',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'massachusetts',
							cfsLabel: 'Boston, MA',
							channelLineup: '1',
							boundSouthWestLat: '42.17818692',
							boundSouthWestLng: '-71.33542864',
							boundNorthEastLat: '42.60717501',
							boundNorthEastLng: '-70.7418638',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'framingham',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'massachusetts',
							cfsLabel: 'Framingham, MA',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'milton',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'massachusetts',
							cfsLabel: 'Milton, MA',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'stoneham',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'massachusetts',
							cfsLabel: 'Stoneham, MA',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'brooklyn',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'new-york-parent',
							cfsLabel: 'Brooklyn, NY',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'manhattan',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'new-york-parent',
							cfsLabel: 'Manhattan, NY',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '10001,10121,10119,10018,10123,10118,10122,10120,10199,10060,10011,10242,10036,10168,10249,10110,10175,10178,10173,10176,10165,10174,10016,10112,10020,10170,10169,10177,10010,10166,10111,10167,10019,10103,10172,10104,10017,10171,10055,10107,10106,10154,10105,10014,10152,10003,10151,10153,10022,10155,07086,10012,10069,10023,07030,10009,10065,10002,11109,07087,10013,10021,10158,10278,10044,11120,07093,10282,10008,10125,10212,10261,10275,10138,10087,10269,10102,10272,10131,10211,10113,10163,10277,10157,10285,10124,10258,10256,10109,10133,10276,10043,10203,10268,10130,10159,10213,10260,10274,10126,07310,10081,10160,10101,10185,10117,10132,10108,10114,10273,10179,10116,10150,10286,10156,10164,10259,10129,10080,10265,10007,10075,10279,10162,10090,10028,10038,10045,10271,07307,07047,10280,10006,11222,10005,11101,10270,07302,10128,10281,10024,10041,11106,11251,10025,11211,11242,07311,11202,11243,11256,11201,11102,10029,07306,11249,11241,07094,11104,10004,11205,07304,07308,10026,07096,11206,11245,10115,11103,07097,07303,07399,10035,07395,07022,11377,07010,10027,11217,11105,11378,11247,07020,11231,11237,10037,11238,11221,11216,10030,07657,11370,10454,07305,10031,11372,11215,10039,10451,11373,11213,10032,10455,11379,11232,11225,07072,07032,11233,07650,11369,07071,11371,07024,07073,10474,07643,07074,11385,10452,10456,07660,11374,11212,07031,11218,11368,10459,11226,11207,11220,11203,07605,07070,07099,07608,10033,07002,07699,07105,07029,11219,10040,11375,10453,07606,11421,10457,10473,11208,11356,07075,10472,07604,07603,10460,11351,11416,11354,11204,11230,11367,07104,11210,10034,11352,11355,11209,07057,07109,11415,11236,11424,11228,07192,07198,07188,07184,07101,07191,07195,07193,07199,07189,07102,11418,07175,11380,11417,11386,11381,07014,07632,07666,11239,10468,07631,07602,07114,07601,10462,07110,10458,07644,10463,11357,07055,11419,10301,11414,11252,07107,10310,10461,11435,07103,11214,11358,07026,11365,11420,11234,11223,11229,11431,11439,11405,11451,11499,11425,07003,10467,11366,07108,11432,07012,07201,07607,10465,07019,07017,10304,10302,10313,10471,10305,10469,07015,07662,11360,07112,11433,07670,07028,07018,11436,07011,11235,11359,07663,11361,07621,11224,07206,10303,11423,07106,07042,10475,07661,07013,07407,07111,07051,11364,10466,10470,07646,07043,10705,11434,07050,07207,11412,07205,11427,07503,07208,10464,10311,11430,07626,11363,11693,07513,10702,07202,07628,11428,07504,11022,10550,11362,11429,10314,10704,07079,10551,07652,07653,07044,11411,11695,07627,11426,07009,11023,11413,11024,11697,07649,07052,10553,07040,07410,11694,07501,11021,11027,07514,07641,10803,10306,11026,07511,07543,07510,07509,07533,07544,07424,07083,07505,11005,11004,10552,11422,11020,07620,11692,10805,10701,07524,07624,11001,07522,11002,07088,07204,07203,07502,07630,11042,10703,11096,10708,11003,07021,10802,10308,07512,07036,07452,10801,07007,07507,11691,11690,07041,11580,07538,11582,07033,11581,11053,11051,11054,11055,11052,11516,11030,11040,07640,07506,07006,07676,10710,11050,07648,07451,07068,07450,07008,11598,10707,11559,10709,11010,10312,07016,10804,07508,11557,07078,07039,10706,11565,07081,07065,07642,07675,10538,11509,07647,07423,07004,11563,11507,07064,11531,07001,10964,11576,07432,11596,07027,11552,11501,07470,11518,11577,07474,11530,07066,10309,10983,10976,10522,07077,07481,07902,07463,07999,07901,10543,11547,07677,07091,10583,07090,11579,11570,10502,07092,07058,11571,07656,11548,10503,11550,11551,07067,07936,11514,11599,07035,11572,10968,11558,07095,07440,07401,10530,10962,07076,08830,11549,07458,10307,07645,07417,10533,07932,11542,10528,11568,11556,11555,11553,11510,10965,07928,08861,07974,11561,10606,11590,07023,11545,07034,08862,07082,11575,10913,10607,10605,08863,07732,07444,07940,10580,07734,07045,07054,11520,07446,07758,07922,10601,07062,07981,08820,07436,11560,10602,10610,07442,07061,11554,07718,10523,11569,07961,08840,08832,10960,07457,07737,10954,07935,11753,07735,11566,10994,10603,11853,10591,07752,07716,07060,07730,08879,07430,08837,11732,10577,07069,07927,11710,11765,11802,11815,11801,07420,10604,07721,07495,10573,07748,07080,11756,07046,10977,07933,07976,11709,10982,08899,07063,07465,08818,07963,07962,07005,10952,10532,10595,08859,10989,11793,07405,11771,07760,07960,07403,07799,11791,11775,08817,07980,11773,07878,07950,11714,08872,11783,07747,06836,07704,07946,10931,10901,08855,07834,11803,07733,07701,08812,10594,06830,08871,10956,11797,10570,08854,10510,10920,07059,11804,08904,06831,07739,07750,11758,11737,07456,07738,10545,08846,08882,11729,11772,11788,08540,08542,08553,08543,08541,08528,08544,08558,08504,08502,08536,08852,08824,08823,08525,08550,08648,08512,08534,08844,08810,08875,08619,08561,08638,08821,08690,08701';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'new-york',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'new-york-parent',
							cfsLabel: 'New York',
							channelLineup: '',
							boundSouthWestLat: '40.3692',
							boundSouthWestLng: '-74.4623',
							boundNorthEastLat: '41.0952',
							boundNorthEastLng: '-73.5136',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'queens',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'new-york-parent',
							cfsLabel: 'Queens, NY',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97038,97013,97002,97032';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'clackamas',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Clackamas, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97341,97368,97380,97367,97388';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'depoe-bay',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Depoe Bay, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97365,97366,97391';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'newport',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Newport, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '97001,97002,97003,97004,97005,97006,97007,97008,97009,97010,97011,97013,97014,97015,97016,97017,97018,97019,97020,97021,97022,97023,97024,97026,97027,97028,97029,97030,97031,97032,97033,97034,97035,97036,97037,97038,97039,97040,97041,97042,97044,97045,97048,97049,97050,97051,97053,97054,97055,97056,97057,97058,97060,97062,97063,97064,97065,97067,97068,97070,97071,97075,97076,97077,97078,97079,97080,97086,97089,97101,97102,97103,97106,97107,97108,97109,97110,97111,97112,97113,97114,97115,97116,97117,97118,97119,97121,97122,97123,97124,97125,97127,97128,97129,97130,97131,97132,97133,97134,97135,97136,97137,97138,97140,97141,97143,97144,97145,97146,97147,97148,97149,97201,97202,97203,97204,97205,97206,97207,97208,97209,97210,97211,97212,97213,97214,97215,97216,97217,97218,97219,97220,97221,97222,97223,97224,97225,97227,97228,97229,97230,97231,97232,97233,97236,97238,97239,97240,97242,97250,97251,97252,97253,97254,97256,97266,97267,97268,97269,97280,97281,97282,97283,97286,97290,97291,97292,97293,97294,97296,97298,97301,97302,97303,97304,97305,97306,97307,97308,97309,97310,97311,97312,97314,97317,97321,97322,97324,97325,97326,97327,97329,97330,97331,97333,97335,97336,97338,97339,97341,97342,97343,97344,97345,97346,97347,97348,97350,97351,97352,97355,97357,97358,97360,97361,97362,97364,97365,97366,97367,97368,97369,97370,97371,97373,97374,97375,97376,97377,97378,97380,97381,97383,97384,97385,97386,97388,97389,97390,97391,97392,97394,97396,97401,97402,97403,97404,97405,97406,97407,97408,97409,97410,97411,97412,97413,97414,97415,97416,97417,97419,97420,97423,97424,97426,97429,97430,97431,97432,97434,97435,97436,97437,97438,97439,97440,97441,97442,97443,97444,97446,97447,97448,97449,97450,97451,97452,97453,97454,97455,97456,97457,97458,97459,97461,97462,97463,97464,97465,97466,97467,97469,97470,97471,97473,97475,97476,97477,97478,97479,97480,97481,97484,97486,97487,97488,97489,97490,97491,97492,97493,97494,97495,97496,97497,97498,97499,97501,97502,97503,97504,97520,97522,97523,97524,97525,97526,97527,97528,97530,97531,97532,97533,97534,97535,97536,97537,97538,97539,97540,97541,97543,97544,97601,97602,97603,97604,97620,97621,97622,97623,97624,97625,97626,97627,97630,97632,97633,97634,97635,97636,97637,97638,97639,97640,97641,97701,97702,97703,97707,97708,97709,97710,97711,97712,97720,97721,97722,97730,97731,97732,97733,97734,97735,97736,97737,97738,97739,97741,97750,97751,97752,97753,97754,97756,97758,97759,97760,97761,97801,97810,97812,97813,97814,97817,97818,97819,97820,97823,97824,97825,97826,97827,97828,97830,97833,97834,97835,97836,97837,97838,97839,97840,97841,97842,97843,97844,97845,97846,97848,97850,97856,97857,97859,97861,97862,97864,97865,97867,97868,97869,97870,97873,97874,97875,97876,97877,97880,97882,97883,97884,97885,97886,97901,97902,97903,97904,97905,97906,97907,97908,97909,97910,97911,97913,97914,97917,97918,97920,98648,98610,98660,98607,98683';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'oregon',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Oregon',
							channelLineup: '',
							boundSouthWestLat: '41.96086147',
							boundSouthWestLng: '-124.7196217',
							boundNorthEastLat: '46.01913111',
							boundNorthEastLng: '-116.3580098',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97301,97303,97305,97306,97317';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'salem',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Salem, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97049,97009,97055,97028,97022,97011,97067';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'sandy',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Sandy, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97378';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'sheridan',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Sheridan, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97381,97071';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'silverton',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Silverton, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '97020,97026,97042,97045,97062,97068,97070,97325,97346,97358,97360,97362,98383,97383,97384,97385,97392';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'willamette-corridor',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'oregon-parent',
							cfsLabel: 'Willamette Corridor, OR',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '18001,18002,18003,18011,18012,18013,18014,18015,18016,18017,18018,18020,18025,18030,18031,18032,18034,18035,18036,18037,18038,18039,18040,18041,18042,18043,18044,18045,18046,18049,18051,18052,18053,18054,18055,18056,18058,18059,18060,18062,18063,18064,18065,18066,18067,18068,18069,18070,18071,18072,18073,18074,18076,18077,18078,18079,18080,18081,18083,18084,18085,18086,18087,18088,18091,18092,18098,18099,18101,18102,18103,18104,18105,18106,18109,18195,18201,18202,18210,18211,18212,18214,18216,18218,18219,18220,18221,18222,18223,18224,18225,18229,18230,18231,18232,18234,18235,18237,18239,18240,18241,18242,18244,18245,18246,18247,18248,18249,18250,18251,18252,18254,18255,18256,18301,18302,18320,18321,18322,18323,18324,18325,18326,18327,18328,18330,18331,18332,18333,18334,18335,18336,18337,18340,18341,18342,18343,18344,18346,18347,18348,18349,18350,18351,18352,18353,18354,18355,18356,18357,18360,18370,18371,18372,18403,18405,18407,18410,18411,18413,18414,18415,18416,18417,18419,18420,18421,18424,18425,18426,18427,18428,18430,18431,18433,18434,18435,18436,18437,18438,18439,18440,18441,18443,18444,18445,18446,18447,18448,18449,18451,18452,18453,18454,18455,18456,18457,18458,18459,18460,18461,18462,18463,18464,18465,18466,18469,18470,18471,18472,18473,18601,18602,18603,18610,18611,18612,18614,18615,18616,18617,18618,18619,18621,18622,18623,18624,18625,18626,18627,18628,18629,18630,18631,18632,18634,18635,18636,18653,18654,18655,18656,18657,18660,18661,18690,18701,18703,18706,18707,18708,18710,18711,18762,18764,18765,18766,18767,18769,18773,18801,18810,18812,18813,18814,18815,18816,18817,18818,18820,18821,18822,18823,18824,18825,18826,18827,18828,18829,18830,18831,18832,18833,18834,18837,18840,18842,18843,18844,18845,18846,18847,18848,18850,18851,18853,18854,18901,18902,18910,18911,18912,18913,18914,18915,18916,18917,18918,18920,18921,18922,18923,18925,18927,18928,18929,18930,18931,18932,18933,18934,18935,18936,18938,18940,18942,18943,18944,18946,18947,18949,18950,18951,18953,18954,18955,18956,18957,18958,18960,18962,18963,18964,18966,18968,18969,18970,18971,18972,18974,18976,18977,18979,18980,18981,18991,19007,19335,19446,19530,19539,19604,19610';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'lehigh-valley',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'pennsylvania',
							cfsLabel: 'Lehigh Valley, PA',
							channelLineup: '1',
							boundSouthWestLat: '40.02889719',
							boundSouthWestLng: '-76.71189999',
							boundNorthEastLat: '41.03505075',
							boundNorthEastLng: '-76.13737595',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '18501,18502,18503,18504,18505,18507,18508,18509,18510,18512,18515,18517,18518,18519,18540,18577,18640,18641,18642,18643,18644,18651,18702,18704,18705,18709';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'luzerne-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'pennsylvania',
							cfsLabel: 'Luzerne County, PA',
							channelLineup: '1',
							boundSouthWestLat: '39.87618385',
							boundSouthWestLng: '-76.33392522',
							boundNorthEastLat: '41.45717903',
							boundNorthEastLng: '-75.56900219',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '19008,19010,19013,19014,19015,19016,19017,19018,19022,19023,19026,19028,19029,19032,19033,19036,19037,19039,19043,19050,19052,19060,19061,19063,19064,19065,19070,19073,19074,19076,19078,19079,19081,19082,19083,19085,19086,19087,19091,19094,19098,19113,19317,19319,19331,19339,19340,19342,19373,19090,19104,19123,19341,19403,19422,19462';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'philadelphia',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'pennsylvania',
							cfsLabel: 'Philadelphia, PA',
							channelLineup: '1',
							boundSouthWestLat: '39.791921',
							boundSouthWestLng: '-75.56699201',
							boundNorthEastLat: '40.24592276',
							boundNorthEastLng: '-74.79452279',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'austin',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Austin, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '76801,76804,76803,76802,76823';
					var serviceableZips = '76801,76802';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'brownwood',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Brownwood, TX',
							channelLineup: '1',
							boundSouthWestLat: '25.60331683',
							boundSouthWestLng: '-106.4883252',
							boundNorthEastLat: '36.49018821',
							boundNorthEastLng: '-93.67028954',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'corpus-christi',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Corpus Christi, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'dallas',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Dallas, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '77002,77019,77021,77023,77024,77032,77040,77041,77042,77044,77055,77056,77063,77064,77066,77067,77068,77069,77070,77072,77079,77080,77081,77084,77095,77340,77375,77377,77379,77380,77381,77382,77386,77389,77406,77407,77429,77433,77449,77450,77459,77469,77471,77478,77479,77488,77493,77494,77498,77502,77581,77583,77901';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'houston',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'entouch',
							parent: 'texas-parent',
							cfsLabel: 'Houston, TX',
							channelLineup: '1',
							boundSouthWestLat: '25.60331683',
							boundSouthWestLng: '-106.4883252',
							boundNorthEastLat: '36.49018821',
							boundNorthEastLng: '-93.67028954',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'midland-odessa',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Midland/Odessa, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'san-antonio',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'San Antonio, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'san-marcos',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'San Marcos, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'temple',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Temple, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '78753,78758,78754,78752,78710,78757,78727,78759,78728,78723,78691,78756,78751,78651,78731,78660,78722,78724,78705,78729,78712,78721,78750,78703,78702,78701,78709,78720,78714,78711,78708,78715,73301,78718,73344,78713,78716,78767,78783,78764,78755,78761,78765,78773,78766,78774,78760,78763,78799,78762,78772,78768,78778,78779,78664,78680,78683,78653,78682,78717,78730,78742,78746,78725,78681,78726,78741,78704,78665,78630,78613,78733,78732,78735,78634,78745,78744,78749,78719,78646,78734,78617,78748,78627,78641,78736,78645,78747,78615,78739,78628,78738,78652,78621,78610,78611,78620,78626,78633,78640,78644,78648,78654,78676,78737,79758,78363,78401,78404,78405,78409,78410,78411,78412,78413,78414,78415,78416,78417,78418,75007,75010,75287,75011,75006,75001,75358,75056,75093,75234,75067,75019,75057,75248,75244,75029,75252,75254,75024,75063,75099,75229,75240,75039,75230,75075,75251,75080,75220,75065,75034,75028,75023,75038,75085,75083,75027,76051,75261,75081,75243,75225,75026,75086,75025,76099,75209,75062,75077,75068,75235,75231,75033,75247,75061,75035,75205,75022,75074,75015,75016,75017,75014,75082,75206,75013,75238,75042,75219,76039,75060,76210,75044,75214,76092,75204,75212,76155,75201,75207,75094,75222,75221,75246,75373,75360,75354,75392,75265,75283,75275,75390,75395,75357,75336,75359,75378,75312,75389,75277,75285,75372,75380,75376,75303,75315,75368,75393,75266,75320,75367,75355,75394,75301,75382,75374,75397,75284,75381,75339,75264,75356,75379,75313,75326,75250,75391,75371,75342,75046,75047,75045,75049,75370,75267,75218,75270,75398,75262,75263,75202,76034,75070,75050,75040,75226,75242,75260,75223,75041,76208,76226,76021,75002,75228,75208,76040,76095,75048,75211,76205,76262,75078,76022,76006,75053,75203,75210,76054,75215,76227,75150,75051,76206,76203,76204,76202,75227,76011,76209,75233,75224,75030,75089,75043,75098,76180,76201,76053,76248,76244,75069,75216,76207,75088,76010,76012,76094,75236,76096,76005,76003,76004,76007,76118,75149,76148,76019,76177,76120,75071,75237,75116,75187,75185,75232,75217,76014,75009,75138,75182,75052,75241,76013,76247,76137,75249,76117,75137,75407,76112,75180,76258,76015,76018,75166,75087,76259,75181,75134,75097,76016,75115,76103,75454,76131,75253,76111,75141,75121,76052,76017,75123,76002,75104,75106,76105,75173,75032,75054,76001,76119,75020,75036,75072,75169,75644,75701,76036,76106,76116,76140,76182,76487,78041,78801,78834,78852,79701,79703,79705,79706,79707,79761,79762,79763,79764,79765,79766,78023,78109,78132,78148,78154,78201,78202,78203,78204,78205,78207,78208,78209,78210,78211,78212,78213,78215,78216,78217,78218,78219,78220,78221,78222,78227,78228,78229,78230,78231,78232,78233,78237,78238,78239,78240,78242,78244,78245,78247,78249,78251,78253,78254,78255,78256,78258,78259,78266,78666,76501,76502,76504,76508,76513,76550,76554,76569,76571,76579,75109,75110,76557,76643,76655,76657,76701,76704,76705,76706,76707,76708,76710,76711,76712,76798';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'texas',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Texas',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'waco',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'grande',
							parent: 'texas-parent',
							cfsLabel: 'Waco, TX',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'virginia',
							active: '',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'virginia-parent',
							cfsLabel: 'Virginia',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98225,98226,98229,98247';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'bellingham',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Bellingham, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'bridge-haven',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Bridge Haven, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98610';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'carson',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Carson, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98816,98831';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'chelan',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Chelan, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98237';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'concrete',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Concrete, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98014,98019';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'duvall',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Duvall, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98252,98272,98290,98296';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'echo-lake',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Echo Lake, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98822';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'entiat',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Entiat, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98255';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'hamilton',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Hamilton, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98027,98029';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'issaquah',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Issaquah, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98325';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'jefferson-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Jefferson County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98310,98311,98312,98314,98337,98315,98383,98322,98345,98359,98370,98378,98380,98384,98386,98393';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'kitsap-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Kitsap County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98320,98336,98356,98361,98377,98532,98565,98555';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'lewis-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Lewis County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98263';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'lyman',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Lyman, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98524,98528,98546,98588,98592';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'mason-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Mason County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98349,98351,98394';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'pierce-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Pierce County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98362,98363';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'port-angeles',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Port Angeles, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98339';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'port-hadlock',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Port Hadlock, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98365';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'port-ludlow',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Port Ludlow, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98366,98367';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'port-orchard',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Port Orchard, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98368';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'port-townsend',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Port Townsend, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98376';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'quilcene',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Quilcene, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98075,98053';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'sammamish',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Sammamish, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98101,98102,98104,98108,98109,98112,98118,98119,98121,98122,98134,98144,98007';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'seattle',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Seattle, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98284';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'sedro-woolley',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Sedro Woolley, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98382';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'sequim',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Sequim, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98221,98223,98232,98233,98235,98238,98257,98273,98274';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'skagit-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Skagit County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98259,98270,98271,98292,98282';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'snohomish-county',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Snohomish County, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98648';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'stevenson',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Stevenson, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '98001,98002,98003,98004,98005,98006,98007,98008,98009,98010,98011,98012,98013,98014,98015,98019,98020,98021,98022,98023,98024,98025,98026,98027,98028,98029,98030,98031,98032,98033,98034,98035,98036,98037,98038,98039,98040,98041,98042,98043,98045,98046,98047,98050,98051,98052,98053,98055,98056,98057,98058,98059,98061,98062,98063,98064,98065,98068,98070,98071,98072,98073,98074,98075,98077,98082,98083,98087,98089,98092,98093,98101,98102,98103,98104,98105,98106,98107,98108,98109,98110,98111,98112,98113,98114,98115,98116,98117,98118,98119,98121,98122,98124,98125,98126,98127,98129,98131,98133,98134,98136,98138,98139,98141,98144,98145,98146,98148,98154,98155,98158,98160,98161,98164,98165,98166,98168,98170,98174,98175,98177,98178,98181,98185,98188,98190,98191,98194,98195,98198,98199,98201,98203,98204,98206,98207,98208,98213,98220,98221,98222,98223,98224,98225,98226,98227,98228,98229,98230,98231,98232,98233,98235,98236,98237,98238,98239,98240,98241,98243,98244,98245,98247,98248,98249,98250,98251,98252,98253,98255,98256,98257,98258,98259,98260,98261,98262,98263,98264,98266,98267,98270,98271,98272,98273,98274,98275,98276,98277,98278,98279,98280,98281,98282,98283,98284,98286,98287,98288,98290,98291,98292,98293,98294,98295,98296,98297,98303,98304,98305,98310,98311,98312,98314,98315,98320,98321,98322,98323,98324,98325,98326,98327,98328,98329,98330,98331,98332,98333,98335,98336,98337,98338,98339,98340,98342,98343,98344,98345,98346,98348,98349,98350,98351,98352,98353,98354,98355,98356,98357,98358,98359,98360,98361,98362,98363,98364,98365,98366,98367,98368,98370,98371,98372,98373,98374,98375,98376,98377,98378,98380,98381,98382,98383,98384,98385,98386,98387,98388,98390,98391,98392,98393,98394,98395,98396,98397,98398,98401,98402,98403,98404,98405,98406,98407,98408,98409,98411,98412,98413,98415,98416,98417,98418,98419,98421,98422,98424,98430,98431,98433,98438,98439,98443,98444,98445,98446,98447,98448,98464,98465,98466,98467,98471,98481,98490,98493,98496,98497,98498,98499,98501,98502,98503,98504,98505,98506,98507,98508,98509,98511,98512,98513,98516,98520,98522,98524,98526,98527,98528,98530,98531,98532,98533,98535,98536,98537,98538,98539,98540,98541,98542,98544,98546,98547,98548,98550,98552,98554,98555,98556,98557,98558,98559,98560,98561,98562,98563,98564,98565,98566,98568,98569,98570,98571,98572,98575,98576,98577,98579,98580,98581,98582,98583,98584,98585,98586,98587,98588,98589,98590,98591,98592,98593,98595,98596,98597,98599,98601,98602,98603,98604,98606,98609,98611,98612,98613,98614,98616,98617,98619,98620,98621,98622,98623,98624,98625,98626,98628,98629,98631,98632,98635,98637,98638,98640,98641,98642,98643,98644,98645,98647,98649,98650,98651,98666,98668,98670,98671,98672,98673,98674,98675,98685,98687,98801,98802,98807,98811,98812,98813,98814,98815,98816,98817,98819,98821,98822,98823,98824,98826,98827,98828,98829,98830,98831,98832,98833,98834,98836,98837,98840,98841,98843,98844,98845,98846,98847,98848,98849,98850,98851,98852,98853,98855,98856,98857,98858,98859,98860,98862,98901,98902,98903,98904,98907,98908,98909,98920,98921,98922,98923,98925,98926,98930,98932,98933,98934,98935,98936,98937,98938,98939,98940,98941,98942,98943,98944,98946,98947,98948,98950,98951,98952,98953,99001,99003,99004,99005,99006,99008,99009,99011,99012,99013,99014,99016,99017,99018,99019,99020,99021,99022,99023,99025,99026,99027,99029,99030,99031,99032,99033,99034,99036,99037,99039,99040,99101,99102,99103,99104,99105,99109,99110,99111,99113,99114,99115,99116,99117,99118,99119,99121,99122,99123,99124,99125,99126,99128,99129,99130,99131,99133,99134,99135,99136,99137,99138,99139,99140,99141,99143,99144,99146,99147,99148,99149,99150,99151,99152,99153,99154,99155,99156,99157,99158,99159,99160,99161,99163,99164,99166,99167,99169,99170,99171,99173,99174,99176,99179,99180,99181,99185,99201,99202,99203,99204,99205,99206,99207,99208,99209,99210,99211,99212,99213,99214,99215,99216,99217,99218,99219,99220,99223,99224,99228,99251,99252,99256,99258,99260,99301,99302,99320,99321,99322,99323,99324,99326,99328,99329,99330,99333,99335,99336,99337,99338,99341,99343,99344,99345,99346,99347,99348,99349,99350,99352,99353,99354,99356,99357,99359,99360,99361,99362,99363,99371,99401,99402,99403';
					var serviceableZips = '';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'washington',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Washington',
							channelLineup: '',
							boundSouthWestLat: '45.54076848',
							boundSouthWestLng: '-124.5367114',
							boundNorthEastLat: '49.01367091',
							boundNorthEastLng: '-117.0112608',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '98236,98239,98249,98253,98277';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'whidbey-island',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'wave',
							parent: 'washington-parent',
							cfsLabel: 'Whidbey Island, WA',
							channelLineup: '1',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '';
					var serviceableZips = '20136';
					var channelLineupActive = '';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'braemar',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'washington-dc-parent',
							cfsLabel: 'Braemar',
							channelLineup: '',
							boundSouthWestLat: '',
							boundSouthWestLng: '',
							boundNorthEastLat: '',
							boundNorthEastLng: '',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
								
					var zips = '20010,20059,20009,20038,20066,20033,20472,20011,20242,20594,20410,20008,20001,20064,20426,20416,20579,20261,20026,20427,20060,20027,20536,20036,20570,20005,20017,20435,20417,56920,20505,20189,20215,20468,56915,56901,20022,20013,20504,20528,20035,20090,20239,20539,56902,20442,20042,20208,20052,20310,20376,20555,20230,20277,20419,20069,20526,20214,20554,20424,20238,20401,20082,20220,20441,20544,20355,20218,20431,20407,20533,20502,20599,20560,20266,20063,20585,20413,20392,20548,20221,20374,20408,20370,20503,56904,20433,20534,20402,20414,20577,20268,20206,20390,20524,20591,20076,20553,20411,20262,20580,20460,20237,20425,20213,20040,20228,20546,20405,20340,20573,20439,20061,20428,20250,20530,20055,20067,20073,20523,20045,20204,20590,20552,20395,20235,20039,20212,20227,20373,20389,20578,20597,20403,20216,20506,20244,20030,20571,20537,20515,20453,20203,20551,20047,20303,20423,20074,20398,20440,20470,20226,20081,20509,20575,20056,20062,20581,20393,20229,20420,20525,20070,20207,20463,20543,20251,20219,20406,20350,20429,20565,20240,20265,20091,20547,20222,20077,20540,20444,20535,20434,20566,20510,20241,20576,20065,20201,20593,20270,20415,20044,20299,20233,20421,20394,20211,20217,20572,20245,20538,20071,20317,56945,20541,20078,20388,20437,20447,20223,20330,20501,20404,20559,20531,20053,20507,20520,20412,20418,20391,20456,20049,20306,20068,20075,20202,20210,20422,20527,20549,20080,20542,20557,20043,20469,20058,20232,20586,20289,20451,20224,20380,20436,20029,20006,20529,20037,20260,20522,20500,20508,20314,20318,20254,20004,20007,20521,20057,20015,20012,20018,20002,20016,20511,20913,20712,20372,22209,20912,20908,20915,20907,20911,20918,20782,20997,20301,20722,20024,20815,22211,20050,20003,22225,20319,22201,22246,20788,20910,20894,20825,20811,20824,20889,20810,20813,20827,22207,20781,22202,56972,56933,56944,20019,20710,20738,22210,22227,22226,20787,20020,22215,22219,20783,22245,22240,22242,20816,22241,22244,22230,22243,22214,22217,22216,20741,22212,20742,20903,20892,22204,20814,22203,20901,20737,20812,20891,22305,22205,20895,22206,22101,20032,20993,20740,20784,20375,20902,22213,20785,20818,20896,22302,20752,22106,22040,22103,20743,22301,22109,22107,22108,22044,22041,22314,22311,20817,22046,22332,20731,22313,22334,22333,22320,20791,20790,20745,22043,20770,20753,20750,20746,22350,20904,22331,20748,20703,20697,20747,20704,20706,20852,20768,22304,20914,22042,20757,20799,22303,22312,20916,20771,22027,20906,20749,22102,20897,20705,22067,22307,20851,20859,22116,22082,22119,22118,22310,22081,22003,22037,20769,20762,22180,20848,20857,20847,20849,22306,20744,20905,20853,22182,22183,22185,22159,22160,22156,22158,22161,20721,20866,20854,22151,22315,20708,22030,22031,20868,20720,20707,20850,22308,20774,20717,20719,20718,22181,22150,20735,20797,20860,20861,20725,20726,20709,20832,20830,22309,22152,20855,22066,22122,22121,22032,22038,20153,22009,22035,20880,20715,22124,20877,20623,20196,22096,20759,20723,22060,20878,22153,20190,20777,20775,20862,20194,20772,20792,20773,20716,22015,20884,20899,20898,20885,20191,20195,20763,20192,20879,20886,20883,20607,22199,22033,21029,21150,20170,22095,20171,22039,20616,21046,20172,20874,20833,22079,21044,20164,20165,21036,20875,22125,20882,20603,20604,21045,20167,20876,20163,20124,20041,22194,22195,20122,21737,20613,20102,20151,20841,22036,22192,20601,21075,20166,21738,20120,20695,20675,20837,20121,21042,20754,22191,20111,20602,21794,20147,21043,20146,20149,20658,20152,21041,21765,20113,22193,20148,20640,20871,20872,20838,20108,20839,21723,21228,20110,20842,20736,21250,20617,20112,21227,22025,20109,22026,21797,21104,20646,20143,21163,20608,20136,21842';
					var serviceableZips = '20001,20002,20003,20004,20005,20006,20007,20008,20009,20010,20011,20012,20015,20016,20017,20018,20019,20020,20024,20032,20036,20037,20052,20057,20136,20650,20653,20706,20814,20815,20816,20817,20877,20878,20879,20886,20901,20902,20903,20906,20910,20912,21053,21227,22042,22046,22207';
					var channelLineupActive = '1';
					if( zips != '' || serviceableZips != '' || channelLineupActive == true ){
						var regionZips = {
							id: '',
							region: 'dc-metro',
							active: 'active',
							zips: zips.split(','),
							sZips: serviceableZips.split(','),
							brand: 'rcn',
							parent: 'washington-dc-parent',
							cfsLabel: 'DC Metro',
							channelLineup: '1',
							boundSouthWestLat: '38.46993919',
							boundSouthWestLng: '-77.73289255',
							boundNorthEastLat: '39.21645409',
							boundNorthEastLng: '-76.47878475',
						};
						
						// ADD TO ALL REGION ZIPS IF REGION IS ACTIVE
						if( regionZips.active == '' || regionZips.active == 'active' ){
							allRegionZips.push(regionZips);
						}
					}
				
					redirectedZips = JSON.parse('[{"zips":"95602,95603,95663","url":"https:\/\/www.astound.com\/california\/placer-county-coming-soon\/"},{"zips":"93433,93483,93442,93443,93446","url":"https:\/\/www.astound.com\/central-coast\/special-offers\/coming-soon\/#get-connected"},{"zips":"97016,98632,98612,97048,98626,98674","url":"https:\/\/cni.net\/residential-fiber-optic-high-speed-internet\/#contact-us"}]');
	redirectedCompanyIDs = JSON.parse('[{"company_ids":"70","url":"https:\/\/www.astound.com\/washington\/special-offers\/cascadelink\/"}]');
		// console.log( allRegionZips );
	
	var completeShadowZipList = '';
			var shadowZipLists = [
							{
					slug: 'corpus-christi',
					zips: '78401,78469,78460,78463,78467,78403,78468,78427,78472,78480,78465,78466,78426,78404,78402,78407,78408,78405,78416,78411,78417,78409,78406,78412,78413,78414,78415,78419,78374,78359,78370,78362,78410,78418,78347,78390,78335,78336,78373,78387',
					cityState: 'Corpus Christi, TX',
				},
							{
					slug: 'waco',
					zips: '76704,76701,76702,76798,76799,76716,76703,76797,76714,76715,76707,76705,76710,76711,76708,76706,76712,76640,76643,76684,76624,76654,76655,76633,76691,76685,76682,76664,76630,76673,76632,76638,76657,76622',
					cityState: 'Waco, TX',
				},
							{
					slug: 'midland-odessa',
					zips: '79707,79703,79710,79711,79704,79708,79712,79701,79702,79765,79705,79762,79758,79706,79761,79769,79760,79768,79782,79766,79764,79783,79741,79763,79776',
					cityState: 'Midland/Odessa, TX',
				},
							{
					slug: 'temple',
					zips: '76554,76533,76534,76569,76508,76503,76502,76513,76501,76504,76511,76571,76573,76564,76518,76559,76579,76548,76537,76523,76530,76557',
					cityState: 'Temple, TX',
				},
							{
					slug: 'dallas',
					zips: '',
					cityState: 'Dallas, TX',
				},
							{
					slug: 'san-antonio',
					zips: '',
					cityState: 'San Antonio, TX',
				},
							{
					slug: 'san-marcos',
					zips: '',
					cityState: 'San Marcos, TX',
				},
							{
					slug: 'austin',
					zips: '',
					cityState: 'Austin, TX',
				},
					];
				completeShadowZipList = '78401,78469,78460,78463,78467,78403,78468,78427,78472,78480,78465,78466,78426,78404,78402,78407,78408,78405,78416,78411,78417,78409,78406,78412,78413,78414,78415,78419,78374,78359,78370,78362,78410,78418,78347,78390,78335,78336,78373,78387,76704,76701,76702,76798,76799,76716,76703,76797,76714,76715,76707,76705,76710,76711,76708,76706,76712,76640,76643,76684,76624,76654,76655,76633,76691,76685,76682,76664,76630,76673,76632,76638,76657,76622,79707,79703,79710,79711,79704,79708,79712,79701,79702,79765,79705,79762,79758,79706,79761,79769,79760,79768,79782,79766,79764,79783,79741,79763,79776,76554,76533,76534,76569,76508,76503,76502,76513,76501,76504,76511,76571,76573,76564,76518,76559,76579,76548,76537,76523,76530,76557,,,,,';