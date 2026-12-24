package sn.maisonchine.backend.security;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import sn.maisonchine.backend.auth.Personnel;
import sn.maisonchine.backend.auth.PersonnelRepository;

/**
 * Lit "Authorization: Bearer <jeton>". Le role est relu en base a chaque
 * requete (pas seulement dans le jeton) : un compte desactive ou dont le role
 * change perd ses droits immediatement. Sans jeton, la requete reste anonyme.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final PersonnelRepository personnelRepository;

    public JwtAuthenticationFilter(JwtService jwtService, PersonnelRepository personnelRepository) {
        this.jwtService = jwtService;
        this.personnelRepository = personnelRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String entete = request.getHeader("Authorization");
        if (entete != null && entete.startsWith("Bearer ")) {
            try {
                String identifiant = jwtService.lire(entete.substring(7)).getSubject();
                Personnel p = personnelRepository.findByIdentifiantIgnoreCase(identifiant)
                        .filter(Personnel::isActif)
                        .filter(x -> !x.isDoitChangerMotDePasse())
                        .orElseThrow();
                var auth = new UsernamePasswordAuthenticationToken(p.getIdentifiant(), null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + p.getRole().name())));
                SecurityContextHolder.getContext().setAuthentication(auth);
            } catch (Exception ex) {
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }
}
