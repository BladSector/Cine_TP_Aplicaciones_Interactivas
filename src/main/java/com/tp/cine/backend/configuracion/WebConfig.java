package com.tp.cine.backend.configuracion;

import com.tp.cine.backend.seguridad.AdminWriteInterceptor;
import com.tp.cine.backend.seguridad.AuditoriaInterceptor;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    private final AdminWriteInterceptor interceptorEscrituraAdmin;
    private final AuditoriaInterceptor auditoriaInterceptor;

    public WebConfig(AdminWriteInterceptor interceptorEscrituraAdmin,
                     AuditoriaInterceptor auditoriaInterceptor) {
        this.interceptorEscrituraAdmin = interceptorEscrituraAdmin;
        this.auditoriaInterceptor = auditoriaInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registro) {
        registro.addInterceptor(auditoriaInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns(
                        "/images/**",
                        "/error"
                )
                .order(0);

        registro.addInterceptor(interceptorEscrituraAdmin)
                .addPathPatterns(
                        "/categorias/**",
                        "/peliculas/**",
                        "/salas/**",
                        "/funciones/**",
                        "/butacas/**",
                        "/productos-confiteria/**",
                        "/entradas/**",
                        "/tickets/**",
                        "/items-consumo/**",
                        "/empleados/**"
                )
                .order(1);
    }
}
