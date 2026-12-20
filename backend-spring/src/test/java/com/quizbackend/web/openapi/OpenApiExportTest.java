package com.quizbackend.web.openapi;

import com.quizbackend.interview.InterviewQuestionRepository;
import com.quizbackend.interview.InterviewSessionRepository;
import com.quizbackend.quiz.QuizRepository;
import com.quizbackend.quiz.QuizResourceRepository;
import com.quizbackend.quiz.QuizService;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.junit.jupiter.api.Test;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springdoc.webmvc.api.OpenApiWebMvcResource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * T12: generates the Spring API's OpenAPI document from the real controllers and compares it with the committed
 * {@code docs/api/spring-openapi.json}. The test FAILS when the committed file is stale, so an API change cannot merge without its contract
 * change being visible in the diff. Regenerate with {@code ./mvnw -Dtest=OpenApiExportTest -Dopenapi.update=true test}.
 *
 * <p>springdoc is a TEST-scope dependency: it is not in the production jar, so production cannot serve {@code /v3/api-docs} or a Swagger UI.
 */
@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "springdoc.api-docs.enabled=true",
        "springdoc.paths-to-match=/api/**",
        "springdoc.writer-with-default-pretty-printer=true",
        "springdoc.writer-with-order-by-keys=true"
})
class OpenApiExportTest {

    @TestConfiguration
    static class DocumentInfo {
        @Bean
        OpenApiCustomizer documentInfo() {
            return openApi -> openApi
                    .info(new Info().title("Angular Quiz Platform - Spring API")
                            .description("Interview Mode sessions, public quiz metadata and the Topic Quiz attempt flow. Generated from the controllers; "
                                    + "the Node API documents its own routes in docs/api/node-openapi.yaml.")
                            .version("1"))
                    .servers(java.util.List.of(new Server().url("/")));
        }
    }

    static final Path SPEC = Path.of("..", "docs", "api", "spring-openapi.json");

    // Read from springdoc directly, NOT over HTTP: the response-policy guard rightly refuses a body that names fields such as
    // `correctOptionIds`, and it must not be weakened for the documentation.
    @Autowired
    private OpenApiWebMvcResource openApi;

    // Same mocks as QuizControllerTest: the repositories are JdbcTemplate-backed and unavailable under the "test" profile.
    @MockitoBean
    private QuizService quizService;
    @MockitoBean
    private QuizRepository quizRepository;
    @MockitoBean
    private InterviewQuestionRepository interviewQuestionRepository;
    @MockitoBean
    private InterviewSessionRepository interviewSessionRepository;
    @MockitoBean
    private QuizResourceRepository quizResourceRepository;

    private String generated() throws Exception {
        String body = new String(openApi.openapiJson(new MockHttpServletRequest(), "/v3/api-docs", Locale.ROOT), StandardCharsets.UTF_8);
        return body.replace("\r\n", "\n").stripTrailing() + "\n";
    }

    @Test
    void theCommittedSpecMatchesTheControllers() throws Exception {
        String actual = generated();
        assertThat(actual).contains("\"openapi\"").contains("/api/interview-sessions");
        if (Boolean.getBoolean("openapi.update")) {
            Files.createDirectories(SPEC.getParent());
            Files.writeString(SPEC, actual, StandardCharsets.UTF_8);
            return;
        }
        assertThat(Files.exists(SPEC)).as("docs/api/spring-openapi.json is missing: run with -Dopenapi.update=true").isTrue();
        String committed = Files.readString(SPEC, StandardCharsets.UTF_8).replace("\r\n", "\n");
        assertThat(actual)
                .as("docs/api/spring-openapi.json is stale: regenerate with ./mvnw -Dtest=OpenApiExportTest -Dopenapi.update=true test")
                .isEqualTo(committed);
    }
}
