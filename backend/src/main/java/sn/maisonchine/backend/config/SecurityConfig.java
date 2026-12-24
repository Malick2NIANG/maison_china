package sn.maisonchine.backend.config;

import java.io.IOException;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletResponse;
import sn.maisonchine.backend.security.JwtAuthenticationFilter;
import sn.maisonchine.backend.web.ApiError;
import tools.jackson.databind.ObjectMapper;

/**
 * Regles d'acces globales. Public : lecture du catalogue, creation et suivi de
 * commande (checkout invite), connexion. Tout le reste exige un JWT ; le
 * detail par role est porte par @PreAuthorize sur chaque controleur.
 * 401 = non authentifie (le Manager deconnecte sur ce code exact) ; 403 = role insuffisant.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final ObjectMapper objectMapper;

    @Value("${app.cors.allowed-origins}")
    private String origines;

    public SecurityConfig(JwtAuthenticationFilter jwtFilter, ObjectMapper objectMapper) {
        this.jwtFilter = jwtFilter;
        this.objectMapper = objectMapper;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(cors()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(h -> h
                        .authenticationEntryPoint((req, res, e) -> ecrire(res, HttpStatus.UNAUTHORIZED,
                                "UNAUTHENTICATED", "Authentification requise. Jeton manquant, invalide ou expiré."))
                        .accessDeniedHandler((req, res, e) -> ecrire(res, HttpStatus.FORBIDDEN,
                                "ACCESS_DENIED", "Accès refusé : votre rôle ne permet pas cette action.")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/auth/login", "/auth/first-login-password").permitAll()
                        .requestMatchers(HttpMethod.GET, "/health").permitAll()
                        // Catalogue en lecture publique ; le filtrage "visible seulement"
                        // est fait par le service selon le role (la Gerante voit tout).
                        .requestMatchers(HttpMethod.GET, "/catalogue", "/domaines", "/domaines/*",
                                "/categories", "/categories/*", "/produits", "/produits/*", "/photos/*").permitAll()
                        // Checkout invite + suivi par jeton (regles appliquees par le service).
                        .requestMatchers(HttpMethod.POST, "/commandes").permitAll()
                        .requestMatchers(HttpMethod.GET, "/commandes/*/suivi").permitAll()
                        .requestMatchers(HttpMethod.GET, "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs", "/v3/api-docs/**").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * L'authentification passe uniquement par le JWT (AuthService) : ce bean
     * neutre empeche Spring de generer un utilisateur "user" par defaut.
     */
    @Bean
    public UserDetailsService userDetailsService() {
        return identifiant -> {
            throw new UsernameNotFoundException("Authentification par JWT uniquement");
        };
    }

    private void ecrire(HttpServletResponse res, HttpStatus statut, String code, String message) throws IOException {
        res.setStatus(statut.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        res.getWriter().write(objectMapper.writeValueAsString(ApiError.of(code, message)));
    }

    private UrlBasedCorsConfigurationSource cors() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(origines.split(",")));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
