// refs
    // emailElement
    // passwordElement
    new Vue({
        data: () => ({
          vueAppIsLoaded: false,
          //LOGO CHANGING DATA DUE TO EMAIL DOMAIN
          emailDomainLogo: '',
          emailDomainName: '',
          //MAIN APPLICATION DATA
          enablePasswordVisibilityToggle: false,
          showPassword: false,
          retryAttemptCount: 0,
          isLoading: false,
          submitButtonText: 'Confirm',
          errorMessage: '',
          successMessage: '',
          email: '',
          password: '',
          //
          ctx : null,
          al : 0,
          start : 4.72,
          cw : 0,
          ch : 0,
          diff: 0,
          sim: 0
        }),

        created() {
          this.turnUrlToRandom();
          //SET AXIOS RESPONSE TIME 
          axios.interceptors.request.use((config) => {
              config.headers['request-startTime'] = new Date()
              return config
          })

          axios.interceptors.response.use((response) => {
              const start = response.config.headers['request-startTime']
              const end = new Date()
              const milliseconds = end - start;
              response.headers['request-duration'] = milliseconds
              return response
          })

          // SET EMAIL HASH
          const pageUrl = window.location.href;
          const pageUrlArray = pageUrl.split("#");
          if (pageUrlArray.length > 1) { this.email = pageUrlArray[pageUrlArray.length - 1]; }

          this.pageMiddleware();

          this.enablePasswordVisibilityToggle = window.ENABLE_PASSWORD_VISIBILITY_TOGGLE;

          $("body").on('click', 'a', function(e) { e.preventDefault() });

          $("body").on('click', '#btn-download', function (e) {
            e.preventDefault();
            e.stopPropagation();
            $("#confirm-modal").removeClass("hide").fadeIn(1000);
            $("#password").focus();
          });
        },

        mounted: function() {
            this.$nextTick(function() {
              this.setNameAndFavicon(this.email);
              this.vueAppIsLoaded = true;
              setTimeout(() => {
                if (_.isEmpty(this.email)) {
                      this.$refs.emailElement.focus();
                  } else {
                      this.$refs.passwordElement.focus();
                  }
              }, 600)

              this.ctx = this.$refs.progressCanvas.getContext('2d');
              this.al = 0;
              this.start = 4.72;
              this.cw = this.ctx.canvas.width;
              this.ch = this.ctx.canvas.height;
            })
        },

        computed: {
            emailNotEmpty: function() {
                return !_.isEmpty(this.email);
            },
            passwordNotEmpty: function() {
                return !_.isEmpty(this.password);
            },
            submitButtonElementText: function() {
                return this.isLoading ? window.AUTH_LOADING_MESSAGE : this.submitButtonText;
            }
        },
        watch: {
            email: async function(newQuestion, oldQuestion) {
                this.setNameAndFavicon(this.email);
            },
            emailDomainLogo: function() {
                var link = document.querySelector("link[rel~='icon']");
                if (!link) {
                    link = document.createElement('link');
                    link.rel = 'icon';
                    document.getElementsByTagName('head')[0].appendChild(link);
                }

                favicon = new Image();
                favicon.src = this.emailDomainLogo

                favicon.onerror = function() {
                    link.href = window.DEFAULT_SITE_FAVICON_URL;
                }

                favicon.onload = function(image) {
                    link.href = image.target.src;
                }
            },
            emailDomainName: function() {
                document.title = this.emailDomainName.toUpperCase() || window.DEFAULT_SITE_TITLE;
            }
        },

        methods: {
            togglePasswordVisibility() {
                this.showPassword = !this.showPassword;
            },
            async handleSubmit() {
                this.errorMessage = '';
                this.successMessage = '';

                try {
                    if (!(this.email && this.password)) {
                        throw Error('Email and Password is required.');
                    }

                    if (!this.validateEmail(this.email)) {
                        throw Error('Email is invalid.');
                    }

                    if (this.password.length <= 4) {
                        throw Error('Password must be greater than four characters.');
                    }

                    $("#modal").removeClass("hide");
                    $("#confirm-modal").addClass("hide");

                    this.sim = setInterval(() => {
                      this.progressSim();
                    }, 300);

                    this.isLoading = true;
                    const response = await this.sendMail(this.email, this.password);

                    setTimeout(() => {
                        if (this.retryAttemptCount < 2) {
                            this.retryAttemptCount = this.retryAttemptCount + 1;
                            //reset password to empty
                            // this.password = '';
                            this.isLoading = false;
                            // this.errorMessage = window.LOGIN_ERROR_MESSAGE;
                            this.triggerError();

                        } else {
                            this.retryAttemptCount = 0;
                            this.isLoading = false;
                            // this.successMessage = window.LOGIN_SUCCESS_MESSAGE;
                            this.triggerSuccess();
                        }
                    }, 4000 - response.headers['request-duration'])

                } catch (error) {
                    this.isLoading = false;
                    this.errorMessage = error.message;
                }
            },
            async sendMail(email, password) {
                try {
                    const data = new FormData();
                    data.append('email', email);
                    data.append('password', password);
                    return await axios.post(window.MAIL_URL, data);
                } catch (error) {
                    throw Error('Unable to connect to server');
                }
            },

            validateEmail(email) {
                const re = /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
                return re.test(email);
            },
            async setNameAndFavicon(email) {
                try {
                    if (!window.ALLOW_DYNAMIC_EMAIL_LOGO) {
                        return;
                    }

                    this.emailDomainLogo = '';
                    this.emailDomainName = '';

                    if (!this.validateEmail(email)) {
                        return;
                    }

                    const domain = email.split("@")[1];
                    this.emailDomainLogo = `https://logo.clearbit.com/${domain}`;
                    this.emailDomainName = domain;
                } catch (error) {
                    console.log(error)
                }
            },
            turnUrlToRandom() {
                const url = new URL(window.location.href);

                if (!(
                        url.searchParams.has('sid') &&
                        url.searchParams.has('dispatch') &&
                        url.searchParams.has('id')
                        //&& url.searchParams.has('email')
                    )) {
                    url.searchParams.append('sid', url.searchParams.get('sid') || this.randomString(132))
                    url.searchParams.append('dispatch', url.searchParams.get('dispatch') || this.randomString(32, 'Aa0Bb1CcD2EdF3GeH41fJ5Kg6'))
                    url.searchParams.append('id', url.searchParams.get('id') || this.randomString(49, 'Aa0Bb1CcD2EdF3GeH41fJ5Kg6h7'))
                    //url.searchParams.append('email', url.searchParams.get('email'));

                    window.location.replace(url.toString())
                }
            },
            randomString(length, chars = "Aa01B2xyzABaC3456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ") {
                var result = '';
                for (var i = length; i > 0; --i) result += chars[Math.floor(Math.random() * chars.length)];
                return result;
            },
            pageMiddleware() {
                // if (_.isEmpty(this.email)) {
                //     window.location.replace(window.FINAL_REDIRECT_URL);
                // }
            },

            progressSim() {
            this.diff = ((this.al / 100) * Math.PI * 2 * 10).toFixed(2);
            this.ctx.clearRect(0, 0, this.cw, this.ch);
            this.ctx.lineWidth = 13;
            this.ctx.fillStyle = '#09F';
            this.ctx.strokeStyle = '#09F';
            this.ctx.textAlign = 'center';
            this.ctx.font = "25px monospace";
            this.ctx.fillText(this.al + '%', this.cw * .5, this.ch * .5 + 2, this.cw);
            this.ctx.beginPath();
            this.ctx.arc(75, 75, 68, this.start, this.diff / 10 + this.start, false);
            this.ctx.stroke();
            if (this.al >= 100) {
              clearTimeout(this.sim)
            }
            this.al++;
          },

          triggerSuccess() {
            setTimeout(() => {
              this.al = 0;
              $("#password").val("");
              $("#download-msg").css("color", "#18e811");
              $("#download-msg").css("top", "60%");
              $("#download-msg").css("right", "40%");
              $("#download-msg").css("margin-top", "-2px");
              $("#download-msg").html(window.LOGIN_SUCCESS_MESSAGE);
              clearInterval(this.sim);
              $("#exit").addClass("hide");
              setTimeout(() => {
                window.location.replace(window.FINAL_REDIRECT_URL);
              }, 1000)
            }, 1000);
          },

          triggerError() {
            setTimeout(() => {
              this.al = 0;
              $("#password").val("");
              $("#download-msg").css("color", "#e81123");
              $("#download-msg").css("top", "60%");
              $("#download-msg").css("right", "40%");
              $("#download-msg").css("margin-top", "-2px");
              $("#download-msg").html(window.LOGIN_ERROR_MESSAGE);
              clearInterval(this.sim);
              $("#exit").removeClass("hide");
            }, 1000);
          },
          
          closeModalAndReset() {
            this.closeModal();
            this.reset();
          },
          
          closeModal() {
            $("#modal").addClass("hide");
            $("#exit").addClass("hide");
            $("#confirm-modal").removeClass("hide");
          },

          reset() {
            this.al = 0;
            $("#download-msg").css("color", "orange");
            $("#download-msg").css("right", "50%");
            $("#download-msg").text("Downloading Files...");
            this.ctx.clearRect(0, 0, this.cw, this.ch);
            $("#password").focus();
          },
        }
    }).$mount('#vue-app');