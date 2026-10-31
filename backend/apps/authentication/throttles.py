from rest_framework.throttling import SimpleRateThrottle


class LoginRateThrottle(SimpleRateThrottle):
    scope = 'login'

    def get_cache_key(self, request, view):
        email = str(request.data.get('email', '')).strip().lower() or 'unknown'
        return self.cache_format % {'scope': self.scope, 'ident': f'{self.get_ident(request)}:{email}'}


class MfaRateThrottle(SimpleRateThrottle):
    scope = 'mfa'

    def get_cache_key(self, request, view):
        ident = request.user.pk if request.user.is_authenticated else self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': ident}
