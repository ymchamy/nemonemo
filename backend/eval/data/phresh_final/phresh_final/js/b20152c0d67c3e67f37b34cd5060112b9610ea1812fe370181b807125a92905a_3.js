let backgroundImages = [
		'https://botsauce.org/forum/uploads/monthly_2023_09/blue-bg.jpg.697afb7e339b70f7ff2592365a03e388.jpg',
		'https://botsauce.org/forum/uploads/monthly_2023_09/2.jpg.70737a67f26cd0a2383300a0e9746b35.jpg',
		'https://botsauce.org/forum/uploads/monthly_2023_09/3.jpg.4f599719fa305e54b7daf4e2e5e8f991.jpg',
		 ,
		 ,
		 ,
		 ,
		 ,
		 ,
		 ,
	];

	function setBackgroundImageSrc(num){
		let selectedImage = backgroundImages[num - 1];
		if (selectedImage){
			document.querySelector('.background-fade-image img').setAttribute('src', selectedImage);
		}
	}