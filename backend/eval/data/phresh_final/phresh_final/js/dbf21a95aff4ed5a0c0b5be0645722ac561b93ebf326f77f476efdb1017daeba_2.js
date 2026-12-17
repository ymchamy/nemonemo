<!--
// Page Bid Timeout
var BID_timeout=1250;
// Ads slots to get bids for and bidder lists
var BID_adUnits = [{
//  code: 'global_header_ad',
  code: '/1027821/Global_Head_Unit',
  mediaTypes: {
    banner: {
      sizes: [728,90]    }
  },
  bids: [{
    bidder: 'criteo',
    params: {
      zoneId: 534160
    }
  },{
    bidder: 'ix',
    params: {
      size: [728,90],
      siteId: 189362
    }
  },{
    bidder: 'districtm',
    params: {
      placementId: 9841125,
      revShare: 0.90
    }
  },{
    bidder: 'pulsepoint',
    params: {
      cf: '728X90',
      cp: '560772',
      ct: '529615'
    }
  },{
    bidder: 'rubicon',
    params: {
      accountId: '16282',
      siteId: '119460',
      zoneId: '564486',
      Sizes: '[2]'
    }
  },{
    bidder: 'aol',
    params: {
      network: '9506.1',
      placement: '4345420'
    }
  },{
    bidder: 'medianet',
    params: {
      cid: '8CUJ0577W',
      crid: '619417898'
    }
  },{
    bidder: 'openx',
    params: {
      unit: '540705920',
      delDomain: 'invaluable-d.openx.net'
    }
  },{
    bidder: 'sovrn',
    params: {
      tagid: '404728'
    }
  },{
    bidder: 'districtmDMX',
    params: {
      dmxid: 130939,
      memberid: 100567
    }
  }]
}];
//-->