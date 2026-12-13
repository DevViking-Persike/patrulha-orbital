FROM --platform=$BUILDPLATFORM golang:1.27.5-alpine@sha256:116c17d8c68fa18fe4d06e6701246279c4640780f2b45d91282fa33b3bc8e3b1 AS build
ARG TARGETOS
ARG TARGETARCH
WORKDIR /src
COPY deploy/site.go .
RUN CGO_ENABLED=0 GOOS="$TARGETOS" GOARCH="$TARGETARCH" go build -trimpath -o /serve site.go

FROM scratch
COPY --from=build /serve /serve
COPY dist/ /site/
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/serve"]
