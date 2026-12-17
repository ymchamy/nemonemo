if (!window.customerHub) {
    window.customerHub = {};
  }
  window.customerHub.storefrontRoutes = {
    login: "https://bagboy.com/customer_authentication/redirect?locale=en&region_country=US?return_url=%2F%23k-hub",
    register: "https://accounts.bagboy.com?locale=en?return_url=%2F%23k-hub",
    logout: "/account/logout",
    profile: "/account",
    addresses: "/account/addresses",
  };
  
  window.customerHub.userId = null;
  
  window.customerHub.storeDomain = "dynamic-brands-rva.myshopify.com";

  

  
    window.customerHub.storeLocale = {
        currentLanguage: 'en',
        currentCountry: 'US',
        availableLanguages: [
          
            {
              iso_code: 'en',
              endonym_name: 'English'
            }
          
        ],
        availableCountries: [
          
            {
              iso_code: 'AF',
              name: 'Afghanistan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AX',
              name: 'Åland Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AL',
              name: 'Albania',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'DZ',
              name: 'Algeria',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AD',
              name: 'Andorra',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AO',
              name: 'Angola',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AI',
              name: 'Anguilla',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AG',
              name: 'Antigua &amp; Barbuda',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AR',
              name: 'Argentina',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AM',
              name: 'Armenia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AW',
              name: 'Aruba',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AC',
              name: 'Ascension Island',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AT',
              name: 'Austria',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AZ',
              name: 'Azerbaijan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BS',
              name: 'Bahamas',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BH',
              name: 'Bahrain',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BD',
              name: 'Bangladesh',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BB',
              name: 'Barbados',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BY',
              name: 'Belarus',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BE',
              name: 'Belgium',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BZ',
              name: 'Belize',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BJ',
              name: 'Benin',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BM',
              name: 'Bermuda',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BT',
              name: 'Bhutan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BO',
              name: 'Bolivia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BA',
              name: 'Bosnia &amp; Herzegovina',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BW',
              name: 'Botswana',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BR',
              name: 'Brazil',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IO',
              name: 'British Indian Ocean Territory',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'VG',
              name: 'British Virgin Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BN',
              name: 'Brunei',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BG',
              name: 'Bulgaria',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BF',
              name: 'Burkina Faso',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BI',
              name: 'Burundi',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KH',
              name: 'Cambodia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CM',
              name: 'Cameroon',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CV',
              name: 'Cape Verde',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BQ',
              name: 'Caribbean Netherlands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KY',
              name: 'Cayman Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CF',
              name: 'Central African Republic',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TD',
              name: 'Chad',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CL',
              name: 'Chile',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CN',
              name: 'China',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CX',
              name: 'Christmas Island',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CC',
              name: 'Cocos (Keeling) Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CO',
              name: 'Colombia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KM',
              name: 'Comoros',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CG',
              name: 'Congo - Brazzaville',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CD',
              name: 'Congo - Kinshasa',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CK',
              name: 'Cook Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CR',
              name: 'Costa Rica',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CI',
              name: 'Côte d’Ivoire',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'HR',
              name: 'Croatia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CW',
              name: 'Curaçao',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CY',
              name: 'Cyprus',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CZ',
              name: 'Czechia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'DK',
              name: 'Denmark',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'DJ',
              name: 'Djibouti',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'DM',
              name: 'Dominica',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'DO',
              name: 'Dominican Republic',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'EC',
              name: 'Ecuador',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'EG',
              name: 'Egypt',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SV',
              name: 'El Salvador',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GQ',
              name: 'Equatorial Guinea',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ER',
              name: 'Eritrea',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'EE',
              name: 'Estonia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SZ',
              name: 'Eswatini',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ET',
              name: 'Ethiopia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'FK',
              name: 'Falkland Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'FO',
              name: 'Faroe Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'FJ',
              name: 'Fiji',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'FI',
              name: 'Finland',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'FR',
              name: 'France',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GF',
              name: 'French Guiana',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PF',
              name: 'French Polynesia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TF',
              name: 'French Southern Territories',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GA',
              name: 'Gabon',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GM',
              name: 'Gambia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GE',
              name: 'Georgia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GH',
              name: 'Ghana',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GI',
              name: 'Gibraltar',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GR',
              name: 'Greece',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GL',
              name: 'Greenland',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GD',
              name: 'Grenada',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GP',
              name: 'Guadeloupe',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GT',
              name: 'Guatemala',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GG',
              name: 'Guernsey',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GN',
              name: 'Guinea',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GW',
              name: 'Guinea-Bissau',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GY',
              name: 'Guyana',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'HT',
              name: 'Haiti',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'HN',
              name: 'Honduras',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'HK',
              name: 'Hong Kong SAR',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'HU',
              name: 'Hungary',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IS',
              name: 'Iceland',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IN',
              name: 'India',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ID',
              name: 'Indonesia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IQ',
              name: 'Iraq',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IE',
              name: 'Ireland',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IM',
              name: 'Isle of Man',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IL',
              name: 'Israel',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'IT',
              name: 'Italy',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'JM',
              name: 'Jamaica',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'JP',
              name: 'Japan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'JE',
              name: 'Jersey',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'JO',
              name: 'Jordan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KZ',
              name: 'Kazakhstan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KE',
              name: 'Kenya',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KI',
              name: 'Kiribati',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'XK',
              name: 'Kosovo',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KW',
              name: 'Kuwait',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KG',
              name: 'Kyrgyzstan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LA',
              name: 'Laos',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LV',
              name: 'Latvia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LB',
              name: 'Lebanon',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LS',
              name: 'Lesotho',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LR',
              name: 'Liberia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LY',
              name: 'Libya',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LI',
              name: 'Liechtenstein',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LT',
              name: 'Lithuania',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LU',
              name: 'Luxembourg',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MO',
              name: 'Macao SAR',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MG',
              name: 'Madagascar',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MW',
              name: 'Malawi',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MY',
              name: 'Malaysia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MV',
              name: 'Maldives',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ML',
              name: 'Mali',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MT',
              name: 'Malta',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MQ',
              name: 'Martinique',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MR',
              name: 'Mauritania',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MU',
              name: 'Mauritius',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'YT',
              name: 'Mayotte',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MX',
              name: 'Mexico',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MD',
              name: 'Moldova',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MC',
              name: 'Monaco',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MN',
              name: 'Mongolia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ME',
              name: 'Montenegro',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MS',
              name: 'Montserrat',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MA',
              name: 'Morocco',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MZ',
              name: 'Mozambique',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MM',
              name: 'Myanmar (Burma)',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NA',
              name: 'Namibia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NR',
              name: 'Nauru',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NP',
              name: 'Nepal',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NL',
              name: 'Netherlands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NC',
              name: 'New Caledonia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NZ',
              name: 'New Zealand',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NI',
              name: 'Nicaragua',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NE',
              name: 'Niger',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NG',
              name: 'Nigeria',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NU',
              name: 'Niue',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NF',
              name: 'Norfolk Island',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MK',
              name: 'North Macedonia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'NO',
              name: 'Norway',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'OM',
              name: 'Oman',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PK',
              name: 'Pakistan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PS',
              name: 'Palestinian Territories',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PA',
              name: 'Panama',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PG',
              name: 'Papua New Guinea',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PY',
              name: 'Paraguay',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PE',
              name: 'Peru',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PH',
              name: 'Philippines',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PN',
              name: 'Pitcairn Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PL',
              name: 'Poland',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PT',
              name: 'Portugal',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'QA',
              name: 'Qatar',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'RE',
              name: 'Réunion',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'RO',
              name: 'Romania',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'RU',
              name: 'Russia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'RW',
              name: 'Rwanda',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'WS',
              name: 'Samoa',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SM',
              name: 'San Marino',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ST',
              name: 'São Tomé &amp; Príncipe',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SA',
              name: 'Saudi Arabia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SN',
              name: 'Senegal',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'RS',
              name: 'Serbia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SC',
              name: 'Seychelles',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SL',
              name: 'Sierra Leone',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SG',
              name: 'Singapore',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SX',
              name: 'Sint Maarten',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SK',
              name: 'Slovakia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SI',
              name: 'Slovenia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SB',
              name: 'Solomon Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SO',
              name: 'Somalia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ZA',
              name: 'South Africa',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'GS',
              name: 'South Georgia &amp; South Sandwich Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KR',
              name: 'South Korea',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SS',
              name: 'South Sudan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ES',
              name: 'Spain',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LK',
              name: 'Sri Lanka',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'BL',
              name: 'St. Barthélemy',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SH',
              name: 'St. Helena',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'KN',
              name: 'St. Kitts &amp; Nevis',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'LC',
              name: 'St. Lucia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'MF',
              name: 'St. Martin',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'PM',
              name: 'St. Pierre &amp; Miquelon',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'VC',
              name: 'St. Vincent &amp; Grenadines',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SD',
              name: 'Sudan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SR',
              name: 'Suriname',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SJ',
              name: 'Svalbard &amp; Jan Mayen',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'SE',
              name: 'Sweden',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'CH',
              name: 'Switzerland',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TW',
              name: 'Taiwan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TJ',
              name: 'Tajikistan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TZ',
              name: 'Tanzania',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TH',
              name: 'Thailand',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TL',
              name: 'Timor-Leste',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TG',
              name: 'Togo',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TK',
              name: 'Tokelau',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TO',
              name: 'Tonga',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TT',
              name: 'Trinidad &amp; Tobago',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TA',
              name: 'Tristan da Cunha',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TN',
              name: 'Tunisia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TR',
              name: 'Türkiye',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TM',
              name: 'Turkmenistan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TC',
              name: 'Turks &amp; Caicos Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'TV',
              name: 'Tuvalu',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'UM',
              name: 'U.S. Outlying Islands',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'UG',
              name: 'Uganda',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'UA',
              name: 'Ukraine',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'AE',
              name: 'United Arab Emirates',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'US',
              name: 'United States',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'UY',
              name: 'Uruguay',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'UZ',
              name: 'Uzbekistan',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'VU',
              name: 'Vanuatu',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'VA',
              name: 'Vatican City',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'VE',
              name: 'Venezuela',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'VN',
              name: 'Vietnam',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'WF',
              name: 'Wallis &amp; Futuna',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'EH',
              name: 'Western Sahara',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'YE',
              name: 'Yemen',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ZM',
              name: 'Zambia',
              currency_code: 'USD'
            },
          
            {
              iso_code: 'ZW',
              name: 'Zimbabwe',
              currency_code: 'USD'
            }
          
        ]
    };