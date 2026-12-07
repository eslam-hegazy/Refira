package com.refira.landing;

import com.refira.dashboard.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication(
        scanBasePackages = "com.refira",
        exclude = UserDetailsServiceAutoConfiguration.class
)
@EnableJpaRepositories(basePackages = "com.refira")
@EntityScan(basePackages = "com.refira")
@EnableScheduling
@EnableConfigurationProperties(AppProperties.class)
public class LandingApplication {

    public static void main(String[] args) {
        SpringApplication.run(LandingApplication.class, args);
    }
}
