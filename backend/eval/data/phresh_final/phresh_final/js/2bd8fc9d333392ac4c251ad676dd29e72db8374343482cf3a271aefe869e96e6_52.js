const makeLogoMiddle = () => {
            let integrationSection = document.querySelector('[data-name = "integrations"] .integration-section');
            let  integrationHeight = integrationSection.clientHeight;
            console.log('integrationHeight',integrationHeight)
            let leftInner = document.querySelectorAll('[data-name = "integrations"] .left-inner')[0];
            let leftInnerHeight;
            if(window.innerWidth > 1536){
              leftInnerHeight = 144
            }else{
              leftInnerHeight = 80
            }

              //leftInnerHeight = leftInner.scrollHeight ;
              console.log('leftInnerHeight',leftInnerHeight)


            let windowHeight = window.innerHeight
            let windowWidth = window.innerWidth
            console.log('windowHeight',windowHeight)
            console.log('windowWidth',windowWidth)
            let headerHeight = document.querySelector('#navbar').clientHeight;
            let sectionHeight = windowHeight - headerHeight;
            console.log('section height',sectionHeight )
            console.log('headerHeight',headerHeight)
            let contentTopPosition
            if(windowHeight > integrationHeight){
              contentTopPosition = (( integrationHeight - leftInnerHeight ) / 2 )
            }else{
              contentTopPosition =  (( sectionHeight - leftInnerHeight ) / 2 )
            }
            
            //console.log('contentTopPosition',contentTopPosition)
            leftInner.style.position = 'fixed';
            leftInner.style.width = '50%';
            //leftInner.style.width = '200px';
            //leftInner.style.top = contentTopPosition + 'px';
            leftInner.style.top = (windowHeight - leftInnerHeight) / 2 + 50 + 'px';
            console.log("Init top:", (windowHeight - leftInnerHeight) / 2 + 50)
            //leftInner.style.left = '50%';
            //leftInner.style.transform = 'translateX(-50%)';
            leftInner.style.opacity = '1';
            window.addEventListener('scroll',function(){
              
              if(this.scrollY <= 100){
                leftInner.style.top = (windowHeight - leftInnerHeight) / 2 + 50 + 'px';
              }else{
                //let top = (windowHeight - leftInnerHeight ) / 2 + ( this.scrollY ) - 100 - (leftInnerHeight/2)
                //leftInner.style.top = top + 'px';
                //console.log('top:', top)
                //leftInner.style.top = contentTopPosition + ( (this.scrollY/2 ) - 50 ) + 'px';
                leftInner.style.position = 'fixed';
                leftInner.style.width = '50%';
                leftInner.style.top = (windowHeight - leftInnerHeight) / 2 + 'px';
              if(contentTopPosition + ( this.scrollY - 100) + 300 >= integrationHeight  ){
                leftInner.style.opacity = '0';
              }else{
                leftInner.style.opacity = '1';
              }
              }
              
            })
          }

          const resetLogoMiddle = () => {
            let leftInner = document.querySelectorAll('[data-name = "integrations"] .left-inner')[0];
            leftInner.style.position = 'relative';
            leftInner.style.top = 'unset';
          }
          
          window.addEventListener('resize', function(event) {
             if(window.innerWidth >= 768){
              //makeLogoMiddle();
             } else{
              //resetLogoMiddle();
            }

          }, true);

          if(window.innerWidth >= 768){
            //makeLogoMiddle();
          }