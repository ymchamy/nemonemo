document.addEventListener('DOMContentLoaded', function() {
      const checkCompatibility = () => {
        // Vérification pour IE
        if (navigator.userAgent.indexOf('MSIE') !== -1 || navigator.userAgent.indexOf('Trident/') !== -1) {
          return false;
        }

        // Vérification pour Safari
        if (navigator.userAgent.indexOf('Safari') !== -1 && navigator.userAgent.indexOf('Chrome') === -1) {
          const version = parseInt(navigator.userAgent.split('Version/')[1].split(' ')[0]);
          if (version < 9) {
            return false;
          }
        }

        // Vérification pour Firefox
        if (navigator.userAgent.indexOf('Firefox') !== -1) {
          const version = parseInt(navigator.userAgent.split('Firefox/')[1]);
          if (version < 52) {
            return false;
          }
        }

        // Vérification pour Chrome
        if (navigator.userAgent.indexOf('Chrome') !== -1) {
          const version = parseInt(navigator.userAgent.split('Chrome/')[1].split(' ')[0]);
          if (version < 49) {
            return false;
          }
        }

        // Vérification pour Edge
        if (navigator.userAgent.indexOf('Edg') !== -1) {
          const version = parseInt(navigator.userAgent.split('Edg/')[1]);
          if (version < 12) {
            alert('Incompatible browser: Edge');
            return false;
          }
        }

        return true;
      };

      if (!checkCompatibility()) {
        if (document.body) {
          const modalOverlay = document.createElement('div');
          modalOverlay.className = 'modal-overlay';
          document.body.appendChild(modalOverlay);

          const modalDiv = document.createElement('div');
          modalDiv.className = 'custom-modal';
          modalDiv.innerHTML = "<div class='modal-close'>&times;</div><div class='modal-title'>Votre navigateur n\'est plus pris en charge !</div><div class='modal-content'>Pour une meilleure expérience, veuillez mettre à jour votre navigateur ou utiliser un navigateur plus récent comme Google Chrome, Mozilla Firefox, Safari ou Microsoft Edge.</div>";
          document.body.appendChild(modalDiv);

          document.querySelector('.modal-close').addEventListener('click', function() {
            document.body.removeChild(modalDiv);
            document.body.removeChild(modalOverlay);
          });
        } else {
          console.error('document.body is not available.');
        }
      }
    });